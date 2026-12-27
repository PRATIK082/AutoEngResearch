# ECU-EN-DCDC ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-dcdc.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-dcdc.md).

# ECU-EN-DCDC — HV-to-LV DC/DC Converter ECU Deep Dossier

**Canonical ID:** `ECU-EN-DCDC` (`USER-51`) · **Domain:** D6 Energy, Charging & Thermal  
**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/domain-ecu-vmodel-deep-research` · **Date / access date:** 2026-12-26  
**Baselines (read-only):** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D6 domain derivation](../domains/06-energy-charging-thermal.md) · [D6 web reality cross-check](../web-evidence/06-energy-charging-thermal.md) · [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Domain handbook](../README.md)

**Calibration rule:** every ASIL, FTTI, cadence, voltage, current, power, temperature, memory and threshold figure not quoted verbatim from a cited public standard is explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA, HV architecture and thermal design. All safety claims are engineering derivations, not certified items.

---

## 1. ECU working concept, placement gates and envelope

### 1.1 Working concept

`ECU-EN-DCDC` is the primary regulated 12 V nominal energy source in an electrified vehicle (12 V Code A window per [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26). It converts traction HV DC (via `ECU-PT-HV-JB`) across a reinforced galvanically isolated power stage into a controlled low-voltage rail feeding `ECU-EN-EFUSE` distribution channels, the 12 V battery through `ECU-EN-IBS`, and `PWR-LV-CRITICAL` loads (braking, steering, egress, crash and safety supervisor). Unlike a charger, its control loop must survive **cranking and load-dump dips on the LV side**, **HV contactor opening on the HV side**, and **isolation degradation across the barrier**, all without depending on Ethernet or a central compute partition.

The working concept is a two-tier loop. **Fast local loop (G1):** an ASIL-D safety MCU class *(illustrative)* samples HV DC-link voltage, LV bus voltage, LV output current and isolated-stage temperature, executes a 1 ms *(illustrative)* digital voltage/current regulator with soft-start and current limiting, and drives an independent hardware gate-off path. **Envelope and supervisory loop:** `SWC-EN-DCDC-LIM` checks HV/LV isolation, HVIL state and analog plausibility; `SWC-EN-DCDC-PROT` implements power-mode, limp-home and staged shedding coordination; `SWC-EN-DCDC-DIAG` handles Dem/UDS, SecOC/E2E and authenticated calibration. On any safety-relevant violation the ECU drives its own gate-driver disable within the allocated FTTI and asserts a hard-wired safe-state request to `ECU-SY-SAFE` / `ECU-PT-HV-JB`, preserving `PWR-LV-CRITICAL` from the 12 V battery rather than commanding a software-only request through the HPC.

### 1.2 Placement gates G1–G5

| Gate | Assessment for `ECU-EN-DCDC` | Consequence |
|---|---|---|
| `G1` | **Pass / dominant.** Hard real-time isolated power-stage regulation and FTTI-bounded gate-off (< 20 ms *(illustrative)*) must execute locally with no Ethernet dependency. | Retained on `EDGE-LOCAL`; safety loop and gate-off are ECU-local. |
| `G2` | **No migration.** Zone controllers (`ZCU-*`) own downstream eFuse channels and regional I/O; the high-current isolated HV-to-LV stage and HV-side sensing stay at the HV edge. | `ECU-EN-EFUSE` consumes regulated LV rail; it does not host the converter power stage. |
| `G3` | **Non-safety centralisation only.** `ECU-EN-PWR` on `HPC-CENTRAL` publishes vehicle power-mode and load-shed policy over SOME/IP; `ECU-EN-TSUP` publishes coolant/thermal ceilings. | Consumed as advisory/bounded setpoints with E2E and local plausibility; never used as the sole G1 trip path. |
| `G4` | **Shared independent supervision.** Hard-wired HV shutdown and HVIL handoff with `ECU-SY-SAFE`, `ECU-PT-BMS` and `ECU-PT-HV-JB`; dual-inverted safety-enable storage inside the ECU. | Independent monitor can force gate-off even if the primary regulation core fails. |
| `G5` | **Dedicated retention criterion.** A certified isolated power-stage control/soft-start algorithm is retained on dedicated hardware to avoid recertification on migration *(assumption)*. | Software calibration is versioned and CRC-protected; OTA updates are A/B staged with rollback per `REQ-EN-SEC-004`. |

### 1.3 Host, SoC class, stack and envelope

| Attribute | Value | Status / basis |
|---|---|---|
| Canonical host | `EDGE-LOCAL` | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) D6 row |
| SoC / compute class | ASIL-D safety MCU class with lockstep core, independent safety monitor, isolated high/low-side gate-driver interface and reinforced HV-LV barrier *(illustrative)* | Generic class only; no part number mandated. Catalogue states "MCU + power stage" |
| Stack | AUTOSAR Classic Platform (CP), CAN FD with E2E and SecOC, UDS ISO 14229 over ISO 15765-2 / DoIP gateway, Dem/Dcm, FTTI-local hardware gate-off | [D6 domain derivation](../domains/06-energy-charging-thermal.md) §6; [AUTOSAR CP E2E Library](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 |
| HV input range | 250–450 V DC (400 V class) or 550–900 V DC (800 V class) *(assumption)*; galvanic isolation resistance >= 100 Ohm/V DC of working voltage | Voltage classes *(assumption)*; isolation threshold from [UN R100 05 series](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) para 5.1.3.1, accessed 2026-12-26 |
| LV supply / output window | 12 V nominal; functional status class A over Code A 6–16 V DC; transient overvoltage 18 V / 400 ms; load-dump pulses per ISO 16750-2 4.6.4 | [ISO 16750-2:2023 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) Tables 3 and 6 + clause 4.6.4, accessed 2026-12-26 |
| Power / efficiency | 3 kW peak, 1.5 kW continuous *(illustrative)*; peak efficiency 92–96% *(illustrative)*; output current limit and I2T derate *(illustrative)* | D6 baseline "up to 3 kW" *(illustrative)*; [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.2 |
| Thermal / cooling | Liquid-cooled baseplate; linear derate above 65 C coolant ceiling and hard trip at 95 C power-stage junction *(assumption)*; ISO 16750-4 climatic loads by mounting zone | Derate/trip *(assumption)*; [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26 |
| Timing / safety | Control period 1 ms with WCET <= 400 us *(illustrative)*; FTTI < 20 ms *(illustrative)*; soft-start ramp 50–200 ms *(illustrative)*; parked quiescent equivalent < 0.1 W *(assumption)* | D6 `REQ-EN-PER-001/002/004` and `REQ-EN-SAF-004` |
| Diagnostics / security | UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`/`0x29`, `0x2E`, `0x31`; E2E profile on CAN FD signals; SecOC MAC + freshness on safety-relevant PDUs; authenticated calibration CRC | [AUTOSAR CP Dcm SWS R26-11](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf), [SecOC SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) accessed 2026-12-26 |

### 1.4 Variant applicability

| Variant | Applicability | Configuration delta |
|---|---|---|
| `VAR-CEV-001` | Enabled; primary 12 V source during drive and DC charging *(assumption)* | 3 kW peak *(illustrative)*; V2L inactive; aggressive parked quiescent target |
| `VAR-PSUV-001` | Enabled; 12 V rail held while V2L/V2G export and auxiliary loads are active *(assumption)* | Higher continuous auxiliary allocation *(assumption)*; export-interlock handshake with `ECU-EN-V2L` |
| `VAR-CVAN-001` | Enabled; optional 24 V LV bus derivation and commercial-duty thermal profile *(assumption)* | 24 V Code E–H electrical qualification per [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26; derate map variant |

### 1.5 ECU placement and power-path block architecture

Traces `SYS-EN-001`, `ARCH-EN-HW-001`, `REQ-EN-IF-002`, `REQ-EN-SAF-004`.

```mermaid
flowchart LR
    subgraph HV["HV Domain EDGE-LOCAL"]
        PACK["Traction HV REESS"]
        HVJB["ECU-PT-HV-JB Contactors and HVIL"]
        SAFE["ECU-SY-SAFE Hardwired Supervisor"]
    end
    subgraph ECU["ECU-EN-DCDC EDGE-LOCAL G1"]
        HVFE["HV Input Sense and EMI Filter"]
        PSTAGE["Isolated HV to LV Power Stage"]
        LVFE["LV Output Filter and Current Sense"]
        REG["SWC-EN-DCDC-REG"]
        LIM["SWC-EN-DCDC-LIM"]
        PROT["SWC-EN-DCDC-PROT"]
        DIAG["SWC-EN-DCDC-DIAG"]
        GATE["Hardware Gate Driver and Desat"]
        MON["Independent Safety Monitor"]
    end
    subgraph LV["LV Distribution G2 and G3"]
        IBS["ECU-EN-IBS 12V Battery Sensor"]
        EFUSE["ECU-EN-EFUSE Zonal Channels"]
        CRIT["PWR-LV-CRITICAL Brake Steer Egress"]
        PWR["ECU-EN-PWR HPC Power Mode"]
        CACT["CAN FD Bus E2E and SecOC"]
    end
    PACK --> HVJB
    HVJB -->|"HV DC and HVIL state"| HVFE
    HVFE --> PSTAGE
    PSTAGE --> LVFE
    LVFE --> IBS
    LVFE --> EFUSE
    EFUSE --> CRIT
    HVFE --> LIM
    LVFE --> REG
    LVFE --> LIM
    REG --> GATE
    PROT -->|"Power mode and limp-home ceiling"| REG
    LIM -->|"Isolation and plausibility inhibit"| GATE
    MON -->|"Independent gate-off"| GATE
    GATE --> PSTAGE
    GATE -->|"Hardwired trip status"| SAFE
    SAFE -->|"Hardwired HV shutdown"| HVJB
    PWR -->|"SOME/IP power mode advisory"| CACT
    CACT --> DIAG
    DIAG --> PROT
    DIAG --> LIM
```

---

## 2. Use cases

| Use case | Trigger and preconditions | Participants | Expected outcome | Linked scenarios |
|---|---|---|---|---|
| `UC-EN-DCDC-001` HV-to-LV conversion and 12 V bus regulation with load-dump survival | HV contactors closed, HVIL valid, ISO 16750-2 Code A LV window *(assumption)* | `ECU-EN-DCDC`, `ECU-PT-HV-JB`, `ECU-EN-EFUSE`, `ECU-EN-IBS` | Regulated 12 V rail; `PWR-LV-CRITICAL` retained through cranking dips and load dump | `SCN-EN-LV-007` |
| `UC-EN-DCDC-002` Controlled soft-start after HV wake-up | IG_ON or charging wake, HV DC-link within window, LV battery acceptance OK *(illustrative)* | `ECU-EN-DCDC`, `ECU-PT-HV-JB`, `ECU-EN-IBS` | Precharge-like LV ramp with inrush limiting; no LV bus collapse or eFuse nuisance trip | `SCN-EN-LV-007` |
| `UC-EN-DCDC-003` Engine cranking / start-stop LV dip ride-through | Starter or ISG cranking, LV bus dips into ISO 16750-2 starting profile | `ECU-EN-DCDC`, `ECU-PT-SSS`, `ECU-EN-IBS`, `ECU-EN-PWR` | Converter current-limits and boosts to hold critical rail; non-critical channels shed if needed | `SCN-EN-PWR-009` |
| `UC-EN-DCDC-004` HV/LV isolation degradation and electric-shock protection | Isolation resistance approaches the [UN R100 100 Ohm/V DC floor](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) (accessed 2026-12-26, para 5.1.3.1) or HVIL opens | `ECU-EN-DCDC`, `ECU-SY-SAFE`, `ECU-PT-HV-JB`, `ECU-PT-BMS` | Gate driver disabled inside FTTI, hard-wired HV shutdown asserted, DTC latched, driver warning | `SCN-EN-TRM-011` |
| `UC-EN-DCDC-005` Parked quiescent-current control and staged load shedding | IG_OFF, startability margin low, `ECU-EN-PWR` policy active | `ECU-EN-DCDC`, `ECU-EN-PWR`, `ECU-EN-EFUSE`, `ECU-EN-IBS` | Converter enters low-power standby; comfort eFuse channels shed in stages; critical rail retained | `SCN-EN-PWR-009` |
| `UC-EN-DCDC-006` Limp-home on converter overtemperature or coolant loss | Coolant flow plausibility fault or junction overtemp *(assumption)* | `ECU-EN-DCDC`, `ECU-EN-TSUP`, `ECU-EN-COOLP`, `ECU-EN-EFUSE` | Linear power derate, then controlled shutdown with battery-backed critical supply and workshop DTC | `SCN-EN-THM-010` |
| `UC-EN-DCDC-007` V2L export and solar trickle coordination | `VAR-PSUV-001` V2L session active or `ECU-EN-SOLAR` MPPT feeding 12 V | `ECU-EN-DCDC`, `ECU-EN-V2L`, `ECU-EN-SOLAR`, `ECU-EN-IBS` | Reverse-power interlock respected; converter and MPPT share 12 V charge envelope without overcharge | `SCN-EN-V2L-005`, `SCN-EN-SOL-012` |

---

## 3. Mandatory requirement catalogue (all 8 types)

Columns follow `docs/REQUIREMENT_DECOMPOSITION_STANDARD.md` §2. Verification artefacts map to Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-DCDC-FUN-001` | SYS.1 / SWE.1 | The converter shall convert HV DC to a regulated 12 V rail and supply `PWR-LV-CRITICAL` whenever HV is available and no inhibit is latched. | Primary LV supply and startability | ASIL-D *(illustrative)* / P0 | [D6 domain](../domains/06-energy-charging-thermal.md) `REQ-EN-FUN-001..004`; `UC-EN-007`; `ECU-EN-DCDC` | HIL steady-state and transient load sweep (`STP-EN-SYS2-DCDC`) | `SCN-EN-LV-007` |
| `REQ-EN-DCDC-FUN-002` | SWE.1 / SWE.3 | `SWC-EN-DCDC-REG` shall execute a bounded soft-start ramp from 0 to target LV voltage with inrush current limiting before entering closed-loop regulation. | Avoid LV collapse and eFuse nuisance trips | ASIL-D *(illustrative)* / P0 | `REQ-EN-DCDC-FUN-001`; `MOD-EN-DCDC-REG` | Unit ramp and inrush test (`UTP-EN-SWE3-DCDC`) | `SCN-EN-LV-007` |
| `REQ-EN-DCDC-FUN-003` | SYS.2 / SWE.1 | `SWC-EN-DCDC-PROT` shall process `power_mode`, `shed_level` and limp-home ceilings and command a controlled derate or standby transition without dropping critical loads. | Power-mode and thermal coordination | ASIL-B / ASIL-D *(illustrative)* / P0 | `REQ-EN-FUN-004`, `REQ-EN-SAF-004`; `ECU-EN-PWR`, `ECU-EN-EFUSE` | HIL mode-transition matrix (`ITP-EN-SWE2-DCDC`) | `SCN-EN-PWR-009`, `SCN-EN-THM-010` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-DCDC-PER-001` | SWE.1 / SWE.2 | Voltage/current control runnables shall execute at 1 ms *(illustrative)* with WCET <= 400 us *(illustrative)* on the dedicated core. | Deterministic regulation under load steps | ASIL-D *(illustrative)* / P0 | `REQ-EN-PER-002`; `ARCH-EN-SW-DCDC` | WCET measurement and scheduling trace (`ITP-EN-SWE2-DCDC`) | `SCN-EN-LV-007` |
| `REQ-EN-DCDC-PER-002` | SYS.2 / HWE | Isolation/plausibility detection plus local gate-driver disable shall complete within FTTI < 20 ms *(illustrative)* without Ethernet or HPC involvement. | G1 hard real-time safety loop | ASIL-D *(illustrative)* / P0 | `REQ-EN-PER-001`, `REQ-EN-SAF-001`; [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) accessed 2026-12-26 | HIL fault-injection timing capture (`STP-EN-SYS2-DCDC`) | `SCN-EN-TRM-011` |
| `REQ-EN-DCDC-PER-003` | SWE.1 / SWE.2 | CAN FD safety-relevant signals shall be supervised with a timeout <= 50 ms *(illustrative)*; E2E check and safe-state fallback shall complete within one control period *(illustrative)*. | Stale-command protection on LV arbitration | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002`; [AUTOSAR CP E2E Library](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 | E2E corruption and bus-loss injection (`ITP-EN-SWE2-DCDC`) | `SCN-EN-PWR-009` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-DCDC-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent sustained unintended LV overvoltage, LV bus collapse of `PWR-LV-CRITICAL`, and HV-to-LV barrier breach; safe state = gate-driver disable with battery-backed critical rail and hard-wired HV shutdown request on isolation fault. | HARA: loss of braking/steering/egress, electric shock | ASIL-D *(illustrative)*, FTTI < 20 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-4:2018](https://www.iso.org/standard/68386.html) accessed 2026-12-26; `REQ-EN-SAF-001`, `REQ-EN-SAF-004` | FTA/FFI + dual-fault HIL injection (`ATP-EN-SYS1-DCDC`, `STP-EN-SYS2-DCDC`) | `SCN-EN-LV-007`, `SCN-EN-TRM-011` |
| `REQ-EN-DCDC-SAF-002` | SYS.2 / HWE | The isolated stage and independent monitor shall use dual-inverted safety-enable storage (`enable_a` / `enable_b`) and hardware gate-off so a single stuck bit or monitor fault cannot enable the power stage. | Random hardware fault control, FFI | ASIL-D *(illustrative)* / P0 | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) accessed 2026-12-26; `REQ-EN-SAF-004` | Fault-injection unit/HIL test (`UTP-EN-SWE4-DCDC`, `STP-EN-HWE-DCDC`) | `SCN-EN-LV-007` |
| `REQ-EN-DCDC-SAF-003` | SWE.1 / SWE.3 | `SWC-EN-DCDC-LIM` shall verify HV/LV isolation resistance against >= 100 Ohm/V DC of working voltage and inhibit gate enable when below limit or when HVIL is open. | UN R100 electrical safety boundary | ASIL-D *(illustrative)* / P0 | [UN R100 05 series](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) para 5.1.3.1 accessed 2026-12-26; `REQ-EN-ENV-002` | Isolation resistor injection bench and HIL (`STP-EN-HWE-DCDC`) | `SCN-EN-TRM-011` |

### 3.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-DCDC-SEC-001` | SYS.2 / SWE.1 | Safety-relevant CAN FD PDUs from and to `ECU-EN-DCDC` shall carry SecOC MAC with freshness counter; failed authentication shall be reported to Dem and treated as untrusted data. | Prevent spoofed LV setpoints or false shed commands | SEC / ASIL-D *(illustrative)* / P0 | [AUTOSAR CP SecOC SWS](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) accessed 2026-12-26; `REQ-EN-SEC-003` | SecOC negative test and fuzzing (`ITP-EN-SWE2-DCDC`) | `SCN-EN-PWR-009` |
| `REQ-EN-DCDC-SEC-002` | SWE.1 / SWE.2 | Diagnostic write services (`0x2E` calibration, `0x31` routine control) shall require UDS `0x29` Authentication or `0x27` SecurityAccess with HSM-backed challenge-response; no private key material shall be exposed via DID reads. | Protect calibration integrity and diagnostic privilege | SEC / P0 | [AUTOSAR CP Dcm SWS](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) accessed 2026-12-26; `REQ-EN-SEC-003`; [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26 | Diagnostic auth negative test (`ITP-EN-SWE2-DCDC`) | `SCN-EN-PWR-009` |
| `REQ-EN-DCDC-SEC-003` | SWE.1 / SWE.2 | OTA staging of converter firmware and calibration shall use A/B slots with signature verification and rollback on boot failure; a downgraded or CRC-invalid calibration shall inhibit gate enable. | UN R156 SUMS safe update and anti-rollback | SEC / ASIL-B *(illustrative)* / P1 | `REQ-EN-SEC-004`, `REQ-EN-CFG-004` | OTA fault-injection campaign (`STP-EN-SYS2-DCDC`) | `SCN-EN-PWR-009` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-DCDC-DIA-001` | SWE.1 / SWE.3 | The ECU shall report latched faults to Dem with UDS `0x19` ReadDTCInformation, freeze frame (HV/LV voltage, current, temperature, power mode) and fault-counter/debounce status. | Field diagnosability and safety evidence | ASIL-B *(illustrative)* / P0 | [AUTOSAR CP Dem SWS](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) accessed 2026-12-26; `REQ-EN-DIA-001` | UDS `0x19` bench test (`ITP-EN-SWE2-DCDC`) | `SCN-EN-LV-007`, `SCN-EN-TRM-011` |
| `REQ-EN-DCDC-DIA-002` | SWE.1 / SWE.2 | DoIP/CAN diagnostic access shall expose `0x22` DID reads for `lv_bus_v`, `dcdc_i`, `hv_dc_v`, `dcdc_mode`, `iso_res_ohm_per_v`, `lv_critical_ok` and `0x31` RID for soft-start self-test and isolation measurement. | Workshop and end-of-line validation | QM / P1 | `REQ-EN-DIA-002`; [D6 domain](../domains/06-energy-charging-thermal.md) §6 | DID/RID conformance test (`STP-EN-SYS2-DCDC`) | `SCN-EN-LV-007` |
| `REQ-EN-DCDC-DIA-003` | SWE.1 / SWE.3 | The ECU shall distinguish short-circuit latch-off, overtemperature trip, E2E/SecOC failure and soft-start timeout in separate DTCs with a per-event occurrence counter. | Root-cause isolation across shared LV rail | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-DIA-004`; `DTC-EN-DCDC-01..11` (Section 7) | Channel-level injected fault test (`UTP-EN-SWE3-DCDC`) | `SCN-EN-THM-010` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-DCDC-CFG-001` | DOM / SYS.2 | `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` shall select converter rating, LV nominal bus (12 V or optional 24 V *(assumption)*), derate map and eFuse coordination table from authenticated config items. | Vehicle-variant energy architecture | QM / P1 | `REQ-EN-CFG-001..003`; [vehicle variants](../../01b-vehicle-variants/README.md) | Variant matrix build and HIL smoke test (`STP-EN-SYS2-DCDC`) | `SCN-EN-LV-007`, `SCN-EN-V2L-005` |
| `REQ-EN-DCDC-CFG-002` | SWE.1 / SWE.2 | Variant coding and control calibration shall be stored with CRC and monotonic version; invalid, mismatched or downgraded calibration shall inhibit gate enable and set `DTC-EN-DCDC-09` *(illustrative)*. | Prevent unsafe calibration after OTA or service replacement | ASIL-B *(illustrative)* / P0 | `REQ-EN-CFG-004`, `REQ-EN-DCDC-SEC-003` | Calibration corruption injection (`UTP-EN-SWE4-DCDC`) | `SCN-EN-PWR-009` |
| `REQ-EN-DCDC-CFG-003` | SYS.2 / HWE | Hardware strapping or authenticated config shall select the HV input class (400 V / 800 V *(assumption)*) and reinforced isolation component set for the target variant. | Prevent overvoltage of HV-side devices | ASIL-D *(illustrative)* / P0 | [UN R100 05 series](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) accessed 2026-12-26; `ARCH-EN-HW-001` | Config/strapping mismatch bench test (`STP-EN-HWE-DCDC`) | `SCN-EN-LV-007` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-DCDC-IF-001` | SYS.2 / SWE.2 | CAN FD signals `lv_bus_v`, `dcdc_i`, `hv_dc_v`, `dcdc_mode`, `lv_critical_ok`, `shed_level`, `iso_res_ohm_per_v` shall carry E2E CRC + sequence counter and timeout supervision *(illustrative)*. | Detect corrupted or stale safety-relevant signals | ASIL-D *(illustrative)* / P0 | `REQ-EN-IF-002`; [AUTOSAR CP E2EXf SWS](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) accessed 2026-12-26 | E2E error-injection bus test (`ITP-EN-SWE2-DCDC`) | `SCN-EN-LV-007`, `SCN-EN-PWR-009` |
| `REQ-EN-DCDC-IF-002` | SYS.2 / HWE | Hardware interfaces shall include HV DC+ / DC- sense, HVIL loop, LV battery and distribution terminals, GND reference, coolant-temp input and hard-wired gate-off/status lines to `ECU-SY-SAFE`. | Physical power and safety handoff | ASIL-D *(illustrative)* / P0 | `ARCH-EN-HW-001`; `REQ-EN-IF-001` | Pin-level HIL and isolation bench (`STP-EN-HWE-DCDC`) | `SCN-EN-TRM-011` |
| `REQ-EN-DCDC-IF-003` | SYS.2 / SWE.2 | `ECU-EN-DCDC` shall consume SOME/IP `PowerMode` and `ThermalCeiling` advisories from `ECU-EN-PWR` / `ECU-EN-TSUP` via the zonal gateway with signal-to-service translation and local plausibility bounds. | Zonal-to-HPC middleware interoperability | ASIL-B *(illustrative)* / P1 | `REQ-EN-IF-003`; [D6 domain](../domains/06-energy-charging-thermal.md) §3.7 | SOME/IP-SD and translator conformance (`ITP-EN-SWE2-DCDC`) | `SCN-EN-PWR-009`, `SCN-EN-THM-010` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-DCDC-ENV-001` | HWE / SYS.2 | LV control electronics shall withstand ISO 16750-2 DC supply Code A 6–16 V, transient overvoltage 18 V / 400 ms and load-dump test pulses 4.6.4 without uncontrolled reset of HV gate drivers or loss of `PWR-LV-CRITICAL`. | Automotive electrical transient robustness | ASIL-B / ASIL-D *(illustrative)* / P0 | [ISO 16750-2:2023 preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) accessed 2026-12-26; `REQ-EN-ENV-002` | Transient generator bench (`STP-EN-HWE-DCDC`) | `SCN-EN-LV-007` |
| `REQ-EN-DCDC-ENV-002` | HWE / SYS.2 | The converter shall satisfy UN R10 conducted and radiated emission and immunity requirements in drive and charging modes, with switching-frequency spread or filter margin *(assumption)*. | Type-approval EMC | QM / ASIL-D *(illustrative)* / P0 | [UN R10](https://unece.org/sites/default/files/2025-01/R10r6am3e.pdf) accessed 2026-12-26; `REQ-EN-ENV-001` | UN R10 EMC chamber test (`STP-EN-HWE-DCDC`) | `SCN-EN-LV-007` |
| `REQ-EN-DCDC-ENV-003` | HWE / SYS.2 | The isolated HV-LV barrier shall maintain >= 100 Ohm/V DC isolation resistance to electrical chassis over life, with periodic or continuous monitoring and driver warning when below limit. | Electric-shock protection | ASIL-D *(illustrative)* / P0 | [UN R100 05 series](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) para 5.1.3.1 accessed 2026-12-26; [ISO 6469-3:2021](https://www.iso.org/standard/81746.html) accessed 2026-12-26 | Isolation measurement per UN R100 Annex 5A (`STP-EN-HWE-DCDC`) | `SCN-EN-TRM-011` |
| `REQ-EN-DCDC-ENV-004` | HWE | Hardware shall meet ISO 16750-4 climatic loads for its mounting location (underbody / HV bay), including low/high-temperature storage and thermal shock *(assumption)*. | Environmental qualification by installation site | QM / P1 | [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26; `REQ-EN-ENV-004` | Climatic chamber qualification (`STP-EN-HWE-DCDC`) | `SCN-EN-THM-010` |

---

## 4. V-Model chain and paired test artefacts

Development (`REQ`, `HAZ`, `SYS`, `ARCH`, `MOD`) and test (`ATP`, `STP`, `ITP`, `UTP`) artefacts are paired 1:1 under the Spec Kit + `spec-kit-v-model` schema; local toolchain directories are referenced only as plain code (`spec-kit-v-model`, `.opencode/`, `.specify/`), never as links.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-EN-DCDC-DOM-001`, `HAZ-EN-DCDC-001` | Vehicle 12 V availability policy, UN R100 / ISO 6469-3 / ISO 16750-2 / UN R10 regulatory envelope, variants `VAR-CEV-001` / `VAR-PSUV-001` / `VAR-CVAN-001` | `ATP-EN-DCDC-DOM-001` | Vehicle acceptance: critical-rail retention, isolation compliance, parked drain | `ECU-EN-DCDC`, `ECU-EN-EFUSE`, `ECU-EN-IBS` | G0->G1 |
| `SYS.1` | `REQ-EN-DCDC-SYS1-001` | Customer-visible functions `UC-EN-DCDC-001..007`; Safety Goal (no critical LV loss / no barrier breach), FTTI *(illustrative)* | `ATP-EN-DCDC-SYS1-001` | HARA/SOTIF acceptance, safety-goal verification, driver warning checks | `ECU-EN-DCDC`, `ECU-SY-SAFE`, `ECU-PT-HV-JB` | G1 |
| `SYS.2` | `SYS-EN-DCDC-001`, `HAZ-EN-DCDC-002` | `EDGE-LOCAL` allocation, TSR, FTTI budget, G1/G4 hard-wired safe-state path, E2E/SecOC topology | `STP-EN-DCDC-SYS2-001` | HIL system test: soft-start, cranking dip, load dump, isolation fault, E2E loss, OTA precondition | `ECU-EN-DCDC`, `ECU-PT-HV-JB`, `ECU-SY-SAFE`, `ECU-EN-PWR` | G2 |
| `HWE` | `ARCH-EN-DCDC-HW-001` | Isolated HV-LV power stage, reinforced barrier, HV/LV sense, gate driver + desat, independent monitor, ISO 16750-2/-4 and UN R10 margins | `STP-EN-DCDC-HWE-001` | Electrical bench, transient pulse, EMC chamber, thermal chamber, isolation measurement | `ECU-EN-DCDC` | G2 |
| `SWE.1` | `REQ-EN-DCDC-SWE1-001` | SSR for soft-start/PI control, isolation plausibility, dual-inverted enable, Dem reporting, SecOC/E2E, config CRC | `STP-EN-DCDC-SWE1-001` | SIL software-requirement verification with ADC fault injection and diagnostic stimulus | `SWC-EN-DCDC-REG`, `-LIM`, `-PROT`, `-DIAG` | G3 |
| `SWE.2` | `ARCH-EN-DCDC-SW-001` | AUTOSAR CP layering, SWC partitioning, RTE/VFB ports, runnable scheduling, E2EXf/SecOC/Dem/Dcm wiring | `ITP-EN-DCDC-SWE2-001` | SIL/bus integration: RTE wiring, E2E/SecOC, UDS `0x19`/`0x22`/`0x29`/`0x31`, SOME/IP advisory translation | `SWC-EN-DCDC-REG`, `-LIM`, `-PROT`, `-DIAG` | G3 |
| `SWE.3` | `MOD-EN-DCDC-001` | Runnable and state-machine contracts, PI state, debounce filters, safe-state branches, return codes | `UTP-EN-DCDC-SWE3-001` | Module unit test with boundary ADC values, injected E2E CRC corruption, stubbed Dem | `MOD-EN-DCDC-REG`, `MOD-EN-DCDC-LIM`, `MOD-EN-DCDC-PROT`, `MOD-EN-DCDC-DIAG` | G4 |
| `SWE.4` | `MOD-EN-DCDC-002` | Static-allocation MISRA C:2025 / CERT C constructs, dual-inverted safety enables, bounded loops, explicit initialisation | `UTP-EN-DCDC-SWE4-001` | Static analysis, MC/DC structural coverage *(illustrative target)*, stack/WCET worst-case check | All `SWC-EN-DCDC-*` | G5 |

### 4.1 Traceability and status gates

| Trace path | Witness | Status |
|---|---|---|
| `REQ-EN-DCDC-DOM-001` -> `REQ-EN-DCDC-SYS1-001` -> `SYS-EN-DCDC-001` -> `REQ-EN-DCDC-SWE1-001` -> `ARCH-EN-DCDC-SW-001` -> `MOD-EN-DCDC-001` -> `MOD-EN-DCDC-002` | `book/04-requirements/traceability-matrix.md` (D6 `ECU-EN-DCDC` rows) | **Status**: Approved |
| `ATP-EN-DCDC-DOM-001` <-> `REQ-EN-DCDC-DOM-001`; `ATP-EN-DCDC-SYS1-001` <-> `REQ-EN-DCDC-SYS1-001`; `STP-EN-DCDC-SYS2-001` <-> `SYS-EN-DCDC-001`; `STP-EN-DCDC-HWE-001` <-> `ARCH-EN-DCDC-HW-001`; `ITP-EN-DCDC-SWE2-001` <-> `ARCH-EN-DCDC-SW-001`; `UTP-EN-DCDC-SWE3-001` <-> `MOD-EN-DCDC-001`; `UTP-EN-DCDC-SWE4-001` <-> `MOD-EN-DCDC-002` | `specs/*/v-model/traceability-matrix.md` (D6 slice) | **Status**: Approved |
| `HAZ-EN-DCDC-001` (Safety Goals) -> `HAZ-EN-DCDC-002` (TSR/FSR) -> `REQ-EN-DCDC-SWE1-001` (SSR) -> `MOD-EN-DCDC-001` (safety mechanism) -> `MOD-EN-DCDC-002` (defensive guard) | D6 safety case FTA/FMEA | **Status**: Approved *(pending OEM HARA calibration)* |

---

## 5. Function-level decision and interaction views

### 5.1 Converter enable decision flowchart (FR / ALG)

Traces `REQ-EN-DCDC-FUN-001..003`, `REQ-EN-DCDC-SAF-001..003`, `REQ-EN-DCDC-CFG-002`, `REQ-EN-DCDC-IF-001`; the isolation gate uses the [UN R100](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) 100 Ohm/V DC floor (accessed 2026-12-26).

```mermaid
flowchart TD
    A["Wake or HV available"] --> B{"Config CRC and variant valid?"}
    B -->|"no"| SAFE["Safe state: gate off and DTC-EN-DCDC-09"]
    B -->|"yes"| C{"HVIL closed and HV DC inside class window?"}
    C -->|"no"| SAFE
    C -->|"yes"| D{"Isolation >= 100 Ohm/V DC and ADCs plausible?"}
    D -->|"no"| SAFE
    D -->|"yes"| E{"E2E and SecOC on CAN FD valid?"}
    E -->|"no"| F["Use local safe setpoint and Dem event"]
    F --> G{"Power mode permits LV conversion?"}
    E -->|"yes"| G
    G -->|"no"| STBY["Standby: battery supplies critical rail"]
    G -->|"yes"| H["Soft-start ramp with inrush limit"]
    H --> I{"LV voltage reached target within timeout?"}
    I -->|"no"| SAFE
    I -->|"yes"| J["Closed-loop LV voltage and current regulation"]
    J --> K{"Overtemp overcurrent or isolation trip?"}
    K -->|"yes"| SAFE
    K -->|"no"| L{"Cooling or LV load step exceeds ceiling?"}
    L -->|"yes"| M["Limp-home derate and staged shed request"]
    M --> J
    L -->|"no"| J
    SAFE --> DEM["Dem_SetEventStatus FAILED and freeze frame"]
    DEM --> STBY
```

### 5.2 System interaction sequence with fault injection (SYS.2 / SWE.2)

Traces `REQ-EN-DCDC-PER-002`, `REQ-EN-DCDC-SAF-001..003`, `REQ-EN-DCDC-IF-001..003`, `REQ-EN-DCDC-DIA-001`.

```mermaid
sequenceDiagram
    actor DRV as "Driver"
    participant HVJB as "ECU-PT-HV-JB"
    participant DCDC as "ECU-EN-DCDC"
    participant REG as "SWC-EN-DCDC-REG"
    participant LIM as "SWC-EN-DCDC-LIM"
    participant PROT as "SWC-EN-DCDC-PROT"
    participant PWR as "ECU-EN-PWR"
    participant EFUSE as "ECU-EN-EFUSE"
    participant SAFE as "ECU-SY-SAFE"
    participant DEM as "Dem and Dcm"
    DRV->>PWR: "IG_ON or charge wake request"
    PWR->>DCDC: "power_mode ACTIVE and shed_level via E2E"
    HVJB->>DCDC: "HV DC applied and HVIL closed"
    LIM->>LIM: "Check isolation resistance and ADC plausibility"
    LIM-->>REG: "Enable envelope granted"
    REG->>REG: "Soft-start ramp with inrush limit"
    REG-->>EFUSE: "lv_bus_v stable and lv_critical_ok"
    Note over HVJB,EFUSE: "Fault injection: cranking dip or isolation resistance below UN R100 floor"
    alt "Isolation or HVIL fault"
        LIM->>DCDC: "Gate-off request inside FTTI"
        DCDC->>SAFE: "Hardwired safe-state request"
        SAFE->>HVJB: "Open contactors"
        DCDC->>DEM: "Log DTC-EN-DCDC-03 and freeze frame"
        DEM-->>DRV: "Warning telltale"
    else "LV cranking dip only"
        REG->>REG: "Boost current within limit and hold critical rail"
        PROT->>EFUSE: "Request non-critical shed level"
        REG-->>DRV: "Critical loads retained"
    end
```

### 5.3 Power-mode and limp-home state machine (SWE.3)

Traces `REQ-EN-DCDC-FUN-003`, `REQ-EN-DCDC-SAF-001`, `REQ-EN-DCDC-CFG-002`.

```mermaid
stateDiagram-v2
    state "SLEEP Quiescent" as SLEEP
    state "STANDBY LV Battery Only" as STBY
    state "SOFT_START Ramp" as SS
    state "REGULATE Closed Loop" as REG
    state "LIMP_HOME Derated" as LIMP
    state "SAFE_STATE Gate Off" as SAFE
    state "SERVICE Diagnostic" as DIAG
    [*] --> SLEEP
    SLEEP --> STBY : "Wake reason valid and config CRC OK"
    STBY --> SS : "HVIL closed and isolation OK and power mode ACTIVE"
    SS --> REG : "LV target reached before soft-start timeout"
    SS --> SAFE : "Inrush fault or soft-start timeout"
    REG --> LIMP : "Coolant or junction derate or LV load ceiling"
    LIMP --> REG : "Thermal margin recovered and E2E valid"
    REG --> STBY : "IG_OFF or HV removed"
    REG --> SAFE : "Isolation or HVIL or overvoltage or E2E fault"
    LIMP --> SAFE : "Overtemperature trip or short circuit"
    SAFE --> STBY : "Fault cleared and service reset"
    STBY --> DIAG : "UDS 0x29 unlocked diagnostic session"
    DIAG --> STBY : "Diagnostic session closed"
    SAFE --> [*] : "Vehicle off and DTC latched"
```

---

## 6. Per-SWC design

Four concrete SWCs implement the domain-level allocation (`SWC-EN-DCDC-REG`, `-LIM`, `-PROT`, `-DIAG` per [D6 domain](../domains/06-energy-charging-thermal.md) §6). All run on AUTOSAR CP with RTE/VFB ports, E2EXf inverse transformers for safety-relevant CAN FD I-signals and Dem/Dcm BSW services.

### 6.1 `SWC-EN-DCDC-REG` — Soft-Start & Closed-Loop LV Regulation

**Responsibility:** bounded soft-start, inrush limiting, closed-loop LV voltage regulation with current ceiling, feed-forward for cranking dips, and dual-inverted gate-enable handoff. ASIL-D *(illustrative)*.

#### 6.1.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    ADC["ADC HV DC and LV bus and LV current"] --> FILT["Slope filter and ADC plausibility"]
    FILT --> SS["Soft-start ramp generator"]
    SET["Rte_Read_LvTarget_V and I_Ceiling"] --> CLAMP["Ceiling clamp and rate limiter"]
    SS --> PI["PI voltage regulator with anti-windup"]
    CLAMP --> PI
    FILT --> FF["Load step feed-forward"]
    FF --> PI
    PI --> PWM["Duty cycle limiter"]
    PWM --> DUAL["Dual-inverted safety enable A B"]
    INH["Rte_Read_Inhibit from LIM and PROT"] --> DUAL
    DUAL --> GATE["Gate driver command"]
    PWM --> MON["Independent monitor cross-check"]
    MON --> GATE
```

#### 6.1.2 Decision flowchart (SWE.3)

Control period is 1 ms *(illustrative)* per `REQ-EN-DCDC-PER-001`.

```mermaid
flowchart TD
    A["1 ms runnable entry"] --> B{"Inhibit flag set?"}
    B -->|"yes"| Z["Zero duty and disable A B"]
    B -->|"no"| C{"State SOFT_START?"}
    C -->|"yes"| D{"LV_V below ramp target and I below inrush ceiling?"}
    D -->|"yes"| E["Advance ramp by calibrated step"]
    D -->|"no"| F{"LV_V within tolerance for debounce window?"}
    F -->|"yes"| G["Transition to REGULATE"]
    F -->|"no"| T["Soft-start timeout counter increment"]
    T --> U{"Counter above calibrated limit?"}
    U -->|"yes"| Z
    U -->|"no"| E
    C -->|"no"| H{"LV_V above overvoltage ceiling?"}
    H -->|"yes"| Z
    H -->|"no"| I{"LV_I above current ceiling?"}
    I -->|"yes"| J["Clamp duty to current limit and set limp flag"]
    I -->|"no"| K["PI update with anti-windup"]
    J --> L["Write dual-inverted enables"]
    K --> L
    E --> L
    G --> K
```

#### 6.1.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant RTE as "RTE and VFB"
    participant REG as "SWC-EN-DCDC-REG"
    participant LIM as "SWC-EN-DCDC-LIM"
    participant GATE as "Hardware Gate Driver"
    participant DEM as "Dem"
    RTE->>REG: "Read lv_bus_v dcdc_i hv_dc_v and lv_target"
    REG->>LIM: "Request enable permission"
    LIM-->>REG: "Envelope OK or inhibit reason"
    alt "Envelope OK"
        REG->>REG: "Ramp duty and run PI control"
        REG->>GATE: "Set enable_a and inverted enable_b and PWM duty"
        GATE-->>RTE: "Report lv_bus_v convergence"
    else "Inhibit or soft-start timeout"
        REG->>GATE: "Clear enable_a and set enable_b to safe inverse"
        REG->>DEM: "Dem_SetEventStatus FAILED for soft-start or inhibit"
    end
```

#### 6.1.4 State machine / timing view (SWE.3)

```mermaid
stateDiagram-v2
    state "RAMP_INIT" as RI
    state "RAMP_ACTIVE" as RA
    state "REGULATE" as RG
    state "CURRENT_LIMIT" as CL
    state "GATE_OFF" as GO
    [*] --> RI
    RI --> RA : "Envelope granted and HV within window"
    RA --> RG : "LV target reached within debounce window"
    RA --> GO : "Ramp timeout or inrush trip"
    RG --> CL : "LV current above calibrated ceiling"
    CL --> RG : "Current below ceiling with hysteresis"
    RG --> GO : "Overvoltage or inhibit or monitor mismatch"
    CL --> GO : "Sustained short circuit"
    GO --> RI : "Fault cleared and restart command"
```

#### 6.1.5 I/O, scheduling, calibration and failure modes

- **Inputs:** `lv_bus_v`, `dcdc_i`, `hv_dc_v`, `lv_target_v`, `i_ceiling_a`, `inhibit_mask`, `shed_level`; ADC raw values with hardware plausibility flags.
- **Outputs:** `pwm_duty`, `enable_a`, `enable_b`, `dcdc_mode`, `lv_critical_ok`, `limp_flag`, Dem events.
- **Scheduling:** 1 ms *(illustrative)* cyclic runnable, WCET <= 400 us *(illustrative)*; ADC sampling synchronized to PWM valley; inhibit evaluation precedes PI update in the same cycle.
- **Calibration (`MOD-EN-DCDC-REG`):** soft-start step/ramp duration 50–200 ms *(illustrative)*, LV target 13.5–14.5 V *(illustrative)*, PI gains, inrush ceiling, overvoltage ceiling, debounce window, current-limit hysteresis — all CRC-protected per `REQ-EN-DCDC-CFG-002`.
- **Failure modes / DTC/UDS:** `DTC-EN-DCDC-01` (LV undervoltage/collapse), `DTC-EN-DCDC-02` (LV overvoltage/load dump), `DTC-EN-DCDC-05` (secondary overcurrent/short circuit), `DTC-EN-DCDC-07` (soft-start timeout), `DTC-EN-DCDC-10` (gate driver desat/stuck). UDS `0x19` freeze frame + `0x31` RID soft-start self-test *(illustrative)*.

### 6.2 `SWC-EN-DCDC-LIM` — HV/LV Isolation & Protection Envelope

**Responsibility:** supervision of HV/LV isolation resistance, HVIL, HV DC window, LV/ADC plausibility and thermal ceiling; issues the authoritative local gate-inhibit mask. ASIL-D *(illustrative)*.

#### 6.2.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    ISOFE["Isolation sense and leakage current monitor"] --> RES["Ohm per V calculation"]
    HVIL["HVIL and HV DC sense"] --> HVCHK["HV window and contactor state check"]
    TEMP["Coolant and junction temp sense"] --> THCHK["Thermal ceiling and rate check"]
    ADC2["Dual ADC LV sense"] --> PLAUS["Cross-channel plausibility"]
    CFG["Variant HV class config"] --> RES
    CFG --> HVCHK
    RES --> VOTE["Safety envelope voter"]
    HVCHK --> VOTE
    THCHK --> VOTE
    PLAUS --> VOTE
    VOTE --> MASK["Inhibit mask to REG and PROT"]
    VOTE --> HWTRIP["Hardware gate-off and SAFE request"]
    VOTE --> DEMR["Dem event reporting"]
```

#### 6.2.2 Decision flowchart (SWE.3)

Isolation threshold is the [UN R100](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) DC minimum of 100 Ohm/V of working voltage (accessed 2026-12-26); debounce is 3 cycles *(illustrative)*.

```mermaid
flowchart TD
    A["Envelope cycle"] --> B{"Config CRC and HV class valid?"}
    B -->|"no"| INH["Assert inhibit and gate-off"]
    B -->|"yes"| C{"Isolation resistance >= 100 Ohm/V DC?"}
    C -->|"no"| INH
    C -->|"yes"| D{"HVIL closed and HV DC inside class window?"}
    D -->|"no"| INH
    D -->|"yes"| E{"Dual LV ADC readings within plausibility delta?"}
    E -->|"no"| INH
    E -->|"yes"| F{"Junction and coolant below derate ceiling?"}
    F -->|"no"| DER["Set thermal derate flag to PROT"]
    F -->|"yes"| OK["Grant enable envelope"]
    INH --> DTC["Latch corresponding DTC and freeze frame"]
    DER --> DTC
```

#### 6.2.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant SENS as "HV LV and Isolation Sensors"
    participant LIM as "SWC-EN-DCDC-LIM"
    participant REG as "SWC-EN-DCDC-REG"
    participant PROT as "SWC-EN-DCDC-PROT"
    participant SAFE as "ECU-SY-SAFE"
    participant DEM as "Dem and Dcm"
    SENS->>LIM: "HV DC HVIL isolation resistance and dual LV ADC"
    LIM->>LIM: "Compute Ohm per V and plausibility vote"
    alt "Isolation below UN R100 floor or HVIL open"
        LIM->>REG: "Inhibit mask all"
        LIM->>SAFE: "Hardware gate-off and hardwired HV trip"
        LIM->>DEM: "DTC-EN-DCDC-03 or DTC-EN-DCDC-04"
    else "Thermal margin exceeded"
        LIM->>PROT: "Thermal derate flag and temperature raw"
        PROT->>REG: "Reduced current and voltage ceiling"
        LIM->>DEM: "DTC-EN-DCDC-06 PREFAILED"
    else "All envelope checks pass"
        LIM->>REG: "Enable envelope granted"
    end
```

#### 6.2.4 I/O, scheduling, calibration and failure modes

- **Inputs:** HV DC voltage, HVIL state, isolation leakage measurement, dual LV voltage ADC, coolant/junction temperature, variant HV class config.
- **Outputs:** `inhibit_mask`, `thermal_derate_flag`, `iso_res_ohm_per_v`, hardware trip line, `SAFE` hard-wired request, Dem events.
- **Scheduling:** 5 ms *(illustrative)* envelope cycle with an asynchronous < 20 ms *(illustrative)* hardware comparator path independent of the CPU; voter executes before every gate-enable update.
- **Calibration:** isolation trip threshold >= 100 Ohm/V DC per [UN R100 05 series](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) accessed 2026-12-26; ADC plausibility delta *(illustrative)*; thermal derate start 65 C and hard cut-off 95 C *(assumption)*; debounce 3 cycles *(illustrative)*.
- **Failure modes / DTC/UDS:** `DTC-EN-DCDC-03` (isolation below limit), `DTC-EN-DCDC-04` (HV out of range / HVIL open), `DTC-EN-DCDC-06` (overtemperature/coolant loss), `DTC-EN-DCDC-09` (config CRC). UDS `0x22` DID `iso_res_ohm_per_v`; `0x31` RID isolation self-test *(illustrative)*.

### 6.3 `SWC-EN-DCDC-PROT` — Power-Mode, Limp-Home & Gate Protection

**Responsibility:** translate vehicle power-mode, thermal ceilings and shed levels into converter operating ceilings; enforce limp-home and staged load shedding; command fast latch-off on short circuit or stuck gate. ASIL-B / ASIL-D *(illustrative)*.

#### 6.3.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    PWR["SOME/IP PowerMode via ZCU gateway"] --> SIG["Signal to service translation and E2E"]
    TSUP["ThermalCeiling advisory"] --> SIG
    IBS["ECU-EN-IBS lv_soc and startability"] --> SIG
    SIG --> ARB["Power-mode and ceiling arbiter"]
    FLT["LIM thermal derate and REG limp flag"] --> ARB
    ARB --> MODE["Mode table OFF STBY ACTIVE LIMP"]
    MODE --> CEIL["Output voltage and current ceiling"]
    CEIL --> REG["SWC-EN-DCDC-REG"]
    MODE --> SHED["Staged shed request to EFUSE"]
    DESAT["Hardware desat and short circuit"] --> LATCH["Fast latch-off"]
    LATCH --> GATE["Hardware gate driver"]
    LATCH --> MODE
```

#### 6.3.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Power-mode cycle"] --> B{"E2E and SecOC on mode inputs valid?"}
    B -->|"no"| HOLD["Hold last safe ceiling and Dem PREFAILED"]
    B -->|"yes"| C{"Startability margin below threshold?"}
    C -->|"yes"| SHED["Request staged shed level and enter LIMP"]
    C -->|"no"| D{"Thermal derate flag set?"}
    D -->|"yes"| SHED
    D -->|"no"| E{"Mode OFF or HV absent?"}
    E -->|"yes"| STBY["Standby gate off battery feeds critical rail"]
    E -->|"no"| ACT["ACTIVE with nominal ceilings"]
    SHED --> F{"Desat or short circuit latch?"}
    ACT --> F
    F -->|"yes"| LATCH["Hardware latch-off and DTC-EN-DCDC-05 or 10"]
    F -->|"no"| OUT["Issue ceilings to REG and shed to EFUSE"]
    HOLD --> OUT
```

#### 6.3.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant PWR as "ECU-EN-PWR"
    participant TSUP as "ECU-EN-TSUP"
    participant PROT as "SWC-EN-DCDC-PROT"
    participant REG as "SWC-EN-DCDC-REG"
    participant EFUSE as "ECU-EN-EFUSE"
    participant DEM as "Dem and Dcm"
    PWR->>PROT: "power_mode and shed_level E2E"
    TSUP->>PROT: "ThermalCeiling advisory E2E"
    PROT->>PROT: "Bound advisories to local calibrated envelope"
    alt "Startability or thermal limit"
        PROT->>REG: "Reduced voltage current ceiling"
        PROT->>EFUSE: "Shed non-critical channels in stages"
        PROT->>DEM: "DTC-EN-DCDC-11 limp-home active"
    else "Normal active"
        PROT->>REG: "Nominal ceilings"
    end
    Note over PROT,EFUSE: "Fault injection: hardware desat trip"
    PROT->>REG: "Immediate latch-off inhibit"
    REG->>DEM: "DTC-EN-DCDC-05 or DTC-EN-DCDC-10"
```

#### 6.3.4 State machine (SWE.3)

```mermaid
stateDiagram-v2
    state "OFF Gate Latched" as OFF
    state "STANDBY Battery Only" as STBY
    state "ACTIVE Nominal" as ACT
    state "LIMP_HOME Derated" as LIMP
    state "SHED_COORDINATION" as SHED
    state "LATCHOFF Fault" as LATCH
    [*] --> OFF
    OFF --> STBY : "Wake reason valid"
    STBY --> ACT : "HV available and enable envelope granted"
    ACT --> SHED : "Startability margin or thermal ceiling exceeded"
    SHED --> LIMP : "Shed command acknowledged and ceilings reduced"
    LIMP --> ACT : "Margin recovered and E2E valid"
    ACT --> STBY : "IG_OFF or HV removed"
    ACT --> LATCH : "Hardware desat or short circuit"
    LIMP --> LATCH : "Overtemperature trip"
    LATCH --> STBY : "Fault cleared and service reset"
```

#### 6.3.5 I/O, scheduling, calibration and failure modes

- **Inputs:** SOME/IP `PowerMode`, `ThermalCeiling`, CAN FD `shed_level`, `lv_soc`/`startability_ok`, `thermal_derate_flag`, hardware desat/short-circuit status.
- **Outputs:** `lv_target_v`, `i_ceiling_a`, `shed_request`, `dcdc_mode`, `limp_home_active`, hardware latch-off command.
- **Scheduling:** 10 ms *(illustrative)* policy cycle; hardware desat latch-off is asynchronous and independent of software scheduling.
- **Calibration:** staged shed levels 0–3 *(illustrative)*, startability margin threshold *(illustrative)*, advisory bounding limits, limp-home voltage/current ceilings *(illustrative)*, derate hysteresis.
- **Failure modes / DTC/UDS:** `DTC-EN-DCDC-11` (limp-home / staged shedding active), `DTC-EN-DCDC-05` (short-circuit latch-off), `DTC-EN-DCDC-10` (desat/stuck gate), `DTC-EN-DCDC-08` (E2E/SecOC or CAN timeout). UDS `0x22` DID `dcdc_mode`, `0x31` RID gate-driver self-test *(illustrative)*.

### 6.4 `SWC-EN-DCDC-DIAG` — Diagnostics, UDS/Dem, SecOC & Calibration

**Responsibility:** Dem event debouncing and freeze frames, Dcm service dispatch, E2EXf/SecOC status aggregation, authenticated calibration/config checksum verification and security-event logging. QM / ASIL-B *(illustrative)* for diagnostic path; safety inhibit output is ASIL-D *(illustrative)*.

#### 6.4.1 Block architecture (SWE.2)

```mermaid
flowchart TD
    DCM["Dcm UDS 0x10 0x14 0x19 0x22 0x27 0x29 0x2E 0x31"] --> AUTH["Authentication and session gate"]
    AUTH --> DID["DID and RID handler"]
    AUTH --> CFGWR["Authenticated config writer"]
    DEM["Dem event memory and freeze frame"] --> DCM
    E2E["E2EXf inverse transformer status"] -->|"CRC counter timeout"| AGG["Diagnostic aggregator"]
    SEC["SecOC freshness and MAC status"] -->|"Auth fail"| AGG
    SWC["REG LIM PROT fault flags"] --> AGG
    AGG --> DEM
    CFGWR --> CRC["CRC and monotonic version check"]
    CRC --> CFG["Authenticated config item store"]
    CRC -->|"Invalid or downgraded"| INH["Gate-enable inhibit to PROT and LIM"]
```

#### 6.4.2 Decision flowchart (SWE.3)

```mermaid
flowchart TD
    A["Diagnostic or bus event"] --> B{"Security session unlocked?"}
    B -->|"no"| NRC["Dcm NRC 0x33 or 0x34"]
    B -->|"yes"| C{"CRC and monotonic version valid?"}
    C -->|"no"| INH["Inhibit gate enable and set DTC-EN-DCDC-09"]
    C -->|"yes"| D{"E2E or SecOC failure debounce exceeded?"}
    D -->|"yes"| EV["Dem_SetEventStatus FAILED with freeze frame"]
    D -->|"no"| E{"SWC fault flag latched?"}
    E -->|"yes"| EV
    E -->|"no"| OK["Dem_SetEventStatus PASSED and clear pending"]
    INH --> EV
    EV --> LOG["Security event log without key material"]
```

#### 6.4.3 Interaction sequence (SWE.2 / SWE.3)

```mermaid
sequenceDiagram
    participant TST as "Diagnostic Tester over DoIP"
    participant DCM as "Dcm and Authentication"
    participant DIAG as "SWC-EN-DCDC-DIAG"
    participant DEM as "Dem"
    participant PROT as "SWC-EN-DCDC-PROT"
    participant SEC as "SecOC and E2EXf"
    TST->>DCM: "UDS 0x29 Authentication request"
    DCM-->>TST: "Seed and challenge"
    TST-->>DCM: "Signed response"
    DCM->>DIAG: "Security level granted"
    TST->>DIAG: "UDS 0x22 ReadDataByIdentifier lv_bus_v and iso_res_ohm_per_v"
    DIAG-->>TST: "DID response from protected snapshot"
    Note over TST,PROT: "Fault injection: invalid calibration write or SecOC MAC mismatch"
    alt "Calibration CRC invalid"
        TST->>DIAG: "UDS 0x2E WriteDataByIdentifier calibration"
        DIAG->>DIAG: "CRC and version check fails"
        DIAG->>PROT: "Inhibit gate enable"
        DIAG->>DEM: "DTC-EN-DCDC-09 and security event"
    else "SecOC MAC mismatch"
        SEC->>DIAG: "Verification failed"
        DIAG->>DEM: "DTC-EN-DCDC-08 PREFAILED"
    end
```

#### 6.4.4 I/O, scheduling, calibration and failure modes

- **Inputs:** Dcm session/security state, Dem event statuses, E2EXf/SecOC status, SWC fault flags, authenticated config items, freeze-frame data (`lv_bus_v`, `dcdc_i`, `hv_dc_v`, `dcdc_mode`, temperature).
- **Outputs:** DID/RID responses, Dem_SetEventStatus calls, config CRC valid flag, gate-enable inhibit, security-event log.
- **Scheduling:** 20 ms *(illustrative)* aggregator cycle; UDS service handling event-driven through Dcm with non-blocking inhibit propagation.
- **Calibration:** DTC debounce counters (3 consecutive cycles *(illustrative)*), freeze-frame DID list, event-to-DTC mapping, config CRC polynomial/version schema *(illustrative)*.
- **Failure modes / DTC/UDS:** `DTC-EN-DCDC-08` (E2E/SecOC/CAN timeout), `DTC-EN-DCDC-09` (config/calibration CRC), diagnostic tamper/security event log. UDS `0x14` ClearDiagnosticInformation, `0x19` ReadDTCInformation, `0x28` CommunicationControl during flashing.

### 6.5 SWE.4 code-level safety pattern (ASIL-D gate enable)

Static allocation, dual-inverted safety storage, E2E/SecOC-informed inhibit and Dem reporting, MISRA C:2025 / CERT C compliant skeleton (`MOD-EN-DCDC-002`, illustrative). The `EN_DCDC_ISO_MIN_OHM_PER_V` constant maps to the [UN R100](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) 100 Ohm/V DC floor (accessed 2026-12-26); `EN_DCDC_TEMP_CEILING_RAW` is *(assumption)*:

```c
/* SWE.4: ECU-EN-DCDC dual-inverted safety enable guard (illustrative skeleton) */
#include "En_DcdcTypes.h"
#include "Dem.h"
#include "E2E_P01.h"

static uint16 dcdc_enable_a;            /* 0x5A5AU = enabled */
static uint16 dcdc_enable_b;            /* 0xA5A5U = enabled (dual-inverted) */
static uint32 dcdc_fault_latch;

Std_ReturnType En_Dcdc_EnableGate(const uint8 *p_payload, uint16 payload_len,
                                  uint16 hv_v_raw, uint16 iso_ohm_per_v,
                                  uint16 coolant_temp_raw)
{
    E2E_P01CheckStatusType e2e_st;
    Std_ReturnType ret = E_NOT_OK;

    dcdc_enable_a = 0U;
    dcdc_enable_b = 0xFFFFU;            /* default safe: gate disabled */
    if ((p_payload == NULL_PTR) || (payload_len != EN_DCDC_PAYLOAD_LEN)) {
        dcdc_fault_latch |= EN_DCDC_F_E2E;
        (void)Dem_SetEventStatus(EN_DCDC_DTC_E2E, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    (void)E2E_P01Check(&En_Dcdc_E2EConfig, p_payload, &e2e_st);
    if ((e2e_st.State != E2E_P01STATUS_OK) ||
        (hv_v_raw == 0U) ||
        (iso_ohm_per_v < EN_DCDC_ISO_MIN_OHM_PER_V) || /* UN R100 100 Ohm/V DC */
        (coolant_temp_raw > EN_DCDC_TEMP_CEILING_RAW)) { /* (assumption) */
        dcdc_fault_latch |= EN_DCDC_F_ENVELOPE;
        (void)Dem_SetEventStatus(EN_DCDC_DTC_ENVELOPE, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    dcdc_fault_latch = 0U;
    dcdc_enable_a = 0x5A5AU;            /* dual-inverted safety storage */
    dcdc_enable_b = (uint16)(~dcdc_enable_a);
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated failure-mode, DTC and UDS matrix

DTC identifiers are domain-level *(illustrative)* placeholders pending OEM numeric UDS mapping (`REQ-EN-CFG-004`, D6 §7 open item 5). ASIL and FTTI values are *(illustrative)* pending OEM HARA.

| DTC (placeholder) | Failure mode | Owner SWC | Detection / mechanism | Safe state | UDS services / DID / RID |
|---|---|---|---|---|---|
| `DTC-EN-DCDC-01` | LV bus undervoltage / collapse | `REG`, `LIM` | Dual LV ADC + undervoltage comparator *(illustrative)* | Gate off; 12 V battery retains `PWR-LV-CRITICAL` | `0x19`, `0x22` `lv_bus_v` |
| `DTC-EN-DCDC-02` | LV output overvoltage / load dump | `REG`, `LIM` | OV comparator + ISO 16750-2 transient clamp *(illustrative)* | Gate off and clamp | `0x19`, `0x22` `lv_bus_v` |
| `DTC-EN-DCDC-03` | HV-LV isolation below limit | `LIM` | Leakage monitor >= 100 Ohm/V DC [UN R100](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) accessed 2026-12-26 | Gate off within FTTI + hard-wired HV trip | `0x19`, `0x22` `iso_res_ohm_per_v`, `0x31` isolation test |
| `DTC-EN-DCDC-04` | HV input out of range / HVIL open | `LIM` | HV window and HVIL loop | Gate off and HV shutdown request | `0x19`, `0x22` `hv_dc_v` |
| `DTC-EN-DCDC-05` | Secondary overcurrent / short circuit | `REG`, `PROT` | Current sense + hardware desat | Latch-off until service reset | `0x19`, `0x14` |
| `DTC-EN-DCDC-06` | Power-stage overtemperature / coolant loss | `LIM`, `PROT` | Junction/coolant sense + flow plausibility | Derate then gate off | `0x19`, `0x22` `dcdc_mode` |
| `DTC-EN-DCDC-07` | Soft-start timeout / inrush trip | `REG` | Ramp timer + inrush ceiling | Gate off and restart inhibit | `0x19`, `0x31` soft-start self-test |
| `DTC-EN-DCDC-08` | E2E / SecOC / CAN FD timeout | `DIAG`, `PROT` | AUTOSAR E2EXf state machine + SecOC freshness/MAC | Hold last safe ceiling; gate off on sustained loss | `0x19`, `0x28` |
| `DTC-EN-DCDC-09` | Config / calibration CRC invalid or downgraded | `DIAG`, `LIM` | CRC + monotonic version check | Gate-enable inhibit | `0x19`, `0x2E`, `0x29`/`0x27` |
| `DTC-EN-DCDC-10` | Gate-driver stuck / desaturation fault | `PROT`, `REG` | Independent monitor cross-check + desat | Independent hardware gate-off | `0x19`, `0x31` gate-driver test |
| `DTC-EN-DCDC-11` | Limp-home active / staged shedding event | `PROT` | Startability margin + thermal ceiling | Reduced ceilings + `EFUSE` shed | `0x19`, `0x22` `dcdc_mode`, `lv_critical_ok` |

---

## 8. Calibration ledger and open gaps

1. Vehicle-specific HARA for `ECU-EN-DCDC` confirming ASIL-D allocation and FTTI < 20 ms *(illustrative)*; electric-shock and fire hazards are outside ISO 26262-3 scope unless caused by malfunctioning E/E behaviour ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html) accessed 2026-12-26) and are covered by UN R100 / ISO 6469-3.
2. Peak/continuous LV power rating, voltage class (400 V / 800 V *(assumption)*), LV nominal bus for `VAR-CVAN-001` and coolant derate/trip thresholds *(assumption)*.
3. LV bus startability/cranking dip profile and selective coordination with `ECU-EN-EFUSE` channel trip classes and `ECU-EN-IBS` startability prediction (D6 §7 open item 4).
4. Mapping from `DTC-EN-DCDC-01..11` *(illustrative)* placeholders to OEM numeric UDS DTCs, DID and RID lists (D6 §7 open item 5).
5. SecOC freshness-value synchronization and key provisioning boundary with `ECU-SY-HSM`; diagnostic authentication level for `0x2E` calibration writes.
6. Switching-frequency and EMI filter margin for UN R10 compliance in drive, charge and V2L modes *(assumption)*.

---

## Reality Cross-Check

- **ISO 26262 scope boundary.** [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) (accessed 2026-12-26) explicitly excludes hazards of electric shock, fire, smoke, heat, radiation, toxicity, flammability, reactivity, corrosion, release of energy and similar hazards unless directly caused by malfunctioning behaviour of safety-related E/E systems. The `ECU-EN-DCDC` ASIL-D derivation therefore addresses malfunctioning E/E behaviour that drops `PWR-LV-CRITICAL` or produces an unsafe gate state, while HV shock and barrier integrity are anchored in UN R100 and ISO 6469-3. ISO 26262-4:2018 ([accessible here](https://www.iso.org/standard/68386.html), accessed 2026-12-26) supplies the TSR/technical safety concept chain, and ISO 26262-9:2018 ([accessible here](https://www.iso.org/standard/68391.html), accessed 2026-12-26) supplies ASIL-oriented decomposition and coexistence criteria.
- **UN R100 isolation floor is normative, not illustrative.** [UN Regulation No. 100, 05 series](https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng) (accessed 2026-12-26), paragraph 5.1.3.1, sets >= 100 Ohm/V of working voltage for DC buses and >= 500 Ohm/V for AC buses when galvanically isolated, measured per Annex 5A; paragraph 5.1.3.2 sets >= 500 Ohm/V for combined AC/DC buses with a 100 Ohm/V allowance under defined mechanical or double-insulation protection. `REQ-EN-DCDC-SAF-003` and `REQ-EN-DCDC-ENV-003` use the 100 Ohm/V DC floor directly; LV-to-HV reinforced barrier creepage/clearance remains an *(assumption)* pending package selection.
- **ISO 16750-2 electrical loads govern the LV side.** [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) and its [public preview](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) (accessed 2026-12-26) specify Code A 6–16 V DC supply, 18 V / 400 ms transient overvoltage (Table 6), starting profile (4.6.3) and load dump (4.6.4). Because the converter is itself the regulated 12 V source, it must survive these transients without an uncontrolled HV gate-driver reset; LV 124 style component test profiles must be reconciled with the ISO 16750-2 pulse set per OEM specification *(assumption)*.
- **AUTOSAR CP mechanisms are standard, but sufficiency is a system proof.** [AUTOSAR CP SWS E2ELibrary R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) (accessed 2026-12-26) states that E2E protects safety-related data up to ASIL D but that the caller must demonstrate profile adequacy for the considered network; [E2ETransformer SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) (accessed 2026-12-26) maps CRC/counter/timeout errors to Dem PREFAILED; [SecOC SWS R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26) integrates MAC/freshness at PduR and notifies Dem. Safety and security are therefore complementary: SecOC is not a substitute for E2E nor for the independent hardware gate-off.
- **Production placement view.** [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) §2.2 (accessed 2026-12-26) confirms from public zonal power-distribution documentation that the HV-to-LV converter is the primary 12 V source whose failure forces staged load shedding while the 12 V battery preserves the critical rail. This supports `G1` `EDGE-LOCAL` retention and `G2` zoning of downstream eFuse channels, while the 3 kW peak figure remains *(illustrative)* and must be calibrated to peak defrost, eFuse and contactor inrush loads.
- **Contradictions and calibration gaps.** (1) The master catalogue lists `ECU-EN-DCDC` as `ASIL-D` with "CAN FD" only; real isolation, HVIL and fast gate-off require analog/hard-wired interfaces not captured by the bus tag. (2) The D6 thermal arbitration priority (battery > HV electronics > cabin > solar) and 65 C coolant derate *(assumption)* are topology-dependent and cannot be treated as universal. (3) LV 124 and ISO 16750-2 pulse sets are not interchangeable; OEM-specific mapping is unresolved. (4) Every ASIL, FTTI, power, thermal and quiescent number in this dossier other than the cited UN R100 / ISO 16750-2 / ISO 26262 normative statements remains *(illustrative)* or *(assumption)*.

---

## References

- ISO 26262-3:2018 — Road vehicles — Functional safety — Part 3: Concept phase (item definition, HARA, Safety Goals, scope note): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-4:2018 — Part 4: Product development at the system level (TSR, technical safety concept, safety validation): https://www.iso.org/standard/68386.html (accessed 2026-12-26)
- ISO 26262-9:2018 — Part 9: ASIL-oriented and safety-oriented analyses (decomposition, coexistence, dependent failures): https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO 16750-2:2023 — Road vehicles — Environmental conditions and testing for electrical and electronic equipment — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- ISO 16750-2:2023 public preview — Code A 6–16 V (Table 3), 18 V / 400 ms transient overvoltage (Table 6), starting profile 4.6.3, load dump 4.6.4: https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf (accessed 2026-12-26)
- ISO 16750-4 — Part 4: Climatic loads: https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- UN Regulation No. 100 (05 series, incorporated up to 26 September 2025) — electric power train safety, isolation resistance 100 Ohm/V DC / 500 Ohm/V AC, Annex 5A measurement: https://eur-lex.europa.eu/eli/reg/2026/1695/oj/eng (accessed 2026-12-26)
- ISO 6469-3:2021 — Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety: https://www.iso.org/standard/81746.html (accessed 2026-12-26)
- UN Regulation No. 10 — Electromagnetic compatibility: https://unece.org/sites/default/files/2025-01/R10r6am3e.pdf (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS E2ELibrary R25-11 — E2E profiles for ASIL D and caller adequacy obligation: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS E2ETransformer R25-11 — RTE-invoked E2E protection and Dem PREFAILED reporting: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS SecureOnboardCommunication R25-11 — MAC/freshness at PduR, CSM/CSM key handling and Dem reporting: https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS DiagnosticCommunicationManager R26-11 — UDS ISO 14229-1 services including `0x29` Authentication and `0x31` RoutineControl: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)
- AUTOSAR Classic Platform SWS DiagnosticEventManager R24-11 — Dem event memory, fault information to Dcm: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)

