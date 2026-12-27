# ECU-EN-SOLAR ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-solar.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-solar.md).

# ECU-EN-SOLAR — Solar Panel Management ECU Deep V-Model Dossier

**Canonical ID:** `ECU-EN-SOLAR` · **Canonical name:** `Solar Panel Management ECU` · **Catalogue entry:** `USER-54`  
**Domain:** D6 Energy, Charging & Thermal · **Placement:** `ZCU-FL` / gate `G2`  
**Host:** `ZCU-FL` · **SoC class:** MPPT MCU class with buck/boost gate driver and PV string ADC *(illustrative)* · **Stack:** AUTOSAR Classic Platform (CP), LIN / CAN FD, E2E, UDS/DoIP · **Safety:** QM for MPPT optimisation; ASIL-B *(assumption)* for the 12 V overcharge / reverse-blocking protection path feeding `PWR-LV-CRITICAL`  
**Input provenance:** `USER-54` (canonical entry), `WEB-A##` (VIPV / dual-circuit evidence), `DERIVED` (D6 decomposition)  
**Date / access date:** 2026-12-26 · **Branch:** `research/complete-ecu-vcycle-and-architecture`

**Parent links:** [D6 domain V-Model specification](../domains/06-energy-charging-thermal.md) · [D6 web reality cross-check](../web-evidence/06-energy-charging-thermal.md) · [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D6 zonal architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) · [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Vehicle variants](../../01b-vehicle-variants/README.md)

> **Calibration rule:** every ASIL, FTTI, cadence, watt, voltage, current, temperature and threshold figure not quoted verbatim from a cited public standard in `## References` is explicitly marked *(illustrative)* or *(assumption)* pending OEM HARA, PV panel area/irradiance data and 12 V battery-charge acceptance. ASIL is an attribute of a derived safety goal, not of the ECU as a product ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), accessed 2026-12-26); the catalogue `QM` classification applies to energy harvesting, while `G-D6-03` requires explicit safety justification if PV supports `PWR-LV-CRITICAL` during long parked periods.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-EN-SOLAR` performs **maximum power point tracking (MPPT)** on roof-integrated photovoltaic (VIPV) strings and feeds a regulated DC-DC converter into the 12 V bus with reverse-blocking and overcharge protection. It is hosted on `ZCU-FL` (gate `G2`), reports `solar_v`, `solar_i`, `mppt_point`, `pv_fault` and `shed_ready` over E2E-protected CAN FD to `ECU-EN-PWR`, `ECU-EN-IBS` and `ECU-EN-EFUSE`, and participates in staged parked load shedding without ever energising an HV circuit directly.

Production-reality evidence shows VIPV roof glazing with an embedded solar ECU and MPPT converter is mass-production-capable and commonly supplies 12–48 V auxiliary loads, with HV main-battery trickle charging as an option on few vehicles ([VIPV roof technical overview](https://www.agc-automotive.com/en/products-and-solutions/pv-cells-roof), accessed 2026-12-26). A dual-circuit PV system demonstrates the **12 V-buffer-first then HV-converter charging sequence** with MPPT and overcharge protection ([dual-circuit PV converter study](https://www.mdpi.com/1996-1073/12/20/4010), accessed 2026-12-26). A light-commercial-vehicle demonstrator used **10 independent 12 V MPPTs**, a **1.14 kWh LV buffer battery** (0.74 kWh exploitable above 35 % SoC) and activated the LV-to-HV buck-boost only when **LV SoC > 90 % and HV SoC < 98 %** to minimise parasitic losses ([VIPV LCV demonstrator](https://onlinelibrary.wiley.com/doi/full/10.1002/pip.3897), [HV-feed demonstration](https://onlinelibrary.wiley.com/doi/abs/10.1002/solr.202100516), accessed 2026-12-26). IEEE-reviewed topology work evaluates DAB, LLC and flyback DC-DC converters transferring PV energy to 12 V / 48 V auxiliary buses ([VIPV converter topology analysis](https://ieeexplore.ieee.org/document/11131317), accessed 2026-12-26).

**Gap `G-D6-03`:** the 01c `QM` classification for `ECU-EN-SOLAR` is acceptable for MPPT energy optimisation but may be insufficient if PV contributes to safety-relevant 12 V supply during long parked periods. This dossier therefore decomposes the **reverse-blocking and 12 V overcharge cut-out** into an ASIL-B *(assumption)* protection path pending OEM HARA, with independent hardware overvoltage cut-off that does not depend on software.

### 1.2 Placement gates G1–G5

| Gate | Assessment for `ECU-EN-SOLAR` | Consequence |
|---|---|---|
| `G1` | **No migration of HV loops.** PV never drives an HV power stage; the LV DC-DC belongs to `ZCU-FL` regional power electronics. | No G1 hard real-time loop required; hardware overvoltage cut-off stays local. |
| `G2` | **Pass / dominant.** Roof PV strings, MPPT buck/boost and reverse-blocking are `ZCU-FL` physical functions. | Host `ZCU-FL`; publish E2E CAN FD to `ECU-EN-PWR`, `ECU-EN-IBS`, `ECU-EN-EFUSE`. |
| `G3` | **Policy only.** `ECU-EN-PWR` on `HPC-CENTRAL` issues shed levels and parked power-mode; `ECU-PT-BMS` supplies HV charge acceptance if HV trickle is enabled. | Advisory targets only; local overcharge and reverse-blocking hardware remain authoritative. |
| `G4` | **Independent LV protection.** `ECU-EN-IBS` monitors 12 V SOC/voltage and `ECU-EN-EFUSE` protects channels; independent comparator cut-off on PV output. | PV isolated from `PWR-LV-CRITICAL` unless validated by `ECU-EN-IBS` and hardware cut-off. |
| `G5` | **Dedicated retention criterion.** Certified MPPT algorithm retained on `ZCU-FL` MPPT controller to avoid recertification on consolidation *(assumption)*. | Versioned CRC-protected calibration and A/B OTA staging. |

### 1.3 Host, SoC class, stack and envelope

| Attribute | Value | Status / basis |
|---|---|---|
| Canonical host / placement | `ZCU-FL`, gate `G2`, roof PV harness termination | [master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) `USER-54`; [D6 architecture](../../01c-sdv-zonal-architecture/domains/06-energy-charging-thermal.md) |
| SoC / MCU class | Automotive MPPT MCU with multi-channel PV voltage/current ADC, buck/boost PWM, temperature sense and hardware overvoltage comparator *(illustrative class)* | Catalogue `MPPT MCU`; no vendor part mandated |
| Software stack | AUTOSAR CP on `ZCU-FL`: MCAL, E2E, Dem/Dcm, WdgM, RTE/VFB; LIN/CAN FD to `ECU-EN-IBS`, `ECU-EN-PWR`, `ECU-EN-EFUSE`; SOME/IP signal-to-service at G3 boundary | [D6 domain derivation](../domains/06-energy-charging-thermal.md) §6 |
| Harvest envelope | Up to 300 W roof feed *(illustrative, from 01c)*; demonstrator LCV roof modules 4 x 170.1 Wp + 1 x 194.4 Wp with 10 x 12 V MPPTs (sourced example, not a vehicle requirement) | *(illustrative)* / sourced: [VIPV LCV demonstrator](https://onlinelibrary.wiley.com/doi/full/10.1002/pip.3897) accessed 2026-12-26 |
| LV supply / protection | 12 V nominal Code A 6–16 V per ISO 16750-2; hardware reverse-blocking and overvoltage cut-out before connection to 12 V bus; HV trickle feed only via 12 V buffer and separate HV-qualified DC-DC *(programme option)* | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [dual-circuit PV study](https://www.mdpi.com/1996-1073/12/20/4010) accessed 2026-12-26 |
| Timing / quiescent | MPPT update 100–500 ms *(illustrative)*; overcharge cut-off < 20 ms *(illustrative)*; parked quiescent < 0.02 W *(assumption)* aligned with vehicle rest-state budget | D6 `REQ-EN-CFG-003`, `REQ-EN-PER-004`, `REQ-EN-ENV-002` |
| Thermal / EMC / environmental | Natural convection, PV panel derate *(illustrative)*; ISO 16750-4 roof/climatic loads; UN R10 emission/immunity for PV converter conducted onto LV harness | [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633), [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26 |
| Diagnostics / security | UDS `0x10`, `0x14`, `0x19`, `0x22`, `0x27` (legacy SecurityAccess), `0x29` (Authentication), `0x2E`, `0x31`; E2E CRC on CAN FD; authenticated calibration | ISO 14229-1:2026 baseline, [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) |

### 1.4 Variant applicability

| Variant | Applicability | Configuration delta |
|---|---|---|
| `VAR-CEV-001` | Optional *(assumption)*, LV-only 12 V trickle | 300 W *(illustrative)* roof class, reverse-blocking enabled, HV feed disabled |
| `VAR-PSUV-001` | Optional *(assumption)*, LV-only or dual-circuit HV trickle programme option | PV string count and MPPT channel map; HV feed gated on `ECU-PT-BMS` acceptance *(assumption)* |
| `VAR-CVAN-001` | Enabled *(assumption)* fleet roof auxiliary support | Higher roof area possible; LV-buffer-first and overcharge cut-off mandatory *(assumption)* |

Authenticated config items carry CRC and monotonic version; invalid or downgraded calibration inhibits PV converter enable.

### 1.5 Diagram 1 — ECU context, PV power path and protection

```mermaid
flowchart LR
    subgraph EXT["Roof And Vehicle Energy"]
        PV["Roof PV String Array"]
        LV["12 V Bus And LV Battery"]
        HV["HV REESS Optional Programme"]
    end
    subgraph G2["G2 ZCU-FL ECU-EN-SOLAR"]
        MPPT["SWC-EN-SOL-MPPT"]
        PROT["SWC-EN-SOL-PROT"]
        DIAG["SWC-EN-SOL-DIAG"]
        BUCK["MPPT Buck Boost Stage"]
        BLOCK["Reverse Blocking And Hardware Cut Off"]
    end
    subgraph G3G4["G3 G4 Supervisors"]
        PWR["ECU-EN-PWR Power Mode And Shedding"]
        IBS["ECU-EN-IBS LV SOC And Voltage"]
        EFUSE["ECU-EN-EFUSE Zonal Channels"]
        BMS["ECU-PT-BMS HV Acceptance"]
    end
    PV -->|"PV voltage and current"| BUCK
    MPPT -->|"PWM duty"| BUCK
    BUCK --> BLOCK
    PROT -->|"overvoltage comparator and reverse blocking"| BLOCK
    BLOCK --> LV
    PROT -->|"optional gated HV trickle"| HV
    IBS -->|"lv_soc lv_voltage E2E"| PROT
    BMS -->|"hv_charge_acceptance E2E"| PROT
    PWR -->|"shed_level power_mode SOME IP"| DIAG
    DIAG -->|"enable and derate ceiling"| PROT
    EFUSE -->|"channel_status"| DIAG
```

### 1.6 Diagram 2 — Placement gates and PV-enable authority chain

```mermaid
flowchart TD
    A["G0 Variant Coding And Irradiance Available"] --> B["G2 ECU-EN-SOLAR PV String Plausibility"]
    B --> C["G4 ECU-EN-IBS LV SOC And Voltage Via E2E"]
    C --> D["G3 ECU-EN-PWR Power Mode And Shed Level"]
    D --> E{"Hardware Reverse Blocking And Overvoltage Cut Off Clear?"}
    E -->|"no"| Z["FAIL_SAFE PV Converter Gate Off And Reverse Block"]
    E -->|"yes"| F{"LV Battery Charge Acceptance Valid?"}
    F -->|"no"| Z
    F -->|"yes"| G["G2 MPPT Buck Boost Released To 12 V Bus"]
    G --> H{"Optional HV Trickle Gated On BMS And LV SoC Ceiling?"}
    H -->|"no"| I["LV Only Feed Continue"]
    H -->|"yes"| J["G5 Lockstep Runnable And MISRA C Guard"]
    J --> G
```

---

## 2. Use-Case Catalogue

All use cases cite canonical D6 scenario IDs in `../domains/06-energy-charging-thermal.md` and allocate to the SWCs in Section 5.

| Use case | Trigger and preconditions | Participating ECUs | SOLAR SWC chain | Expected outcome / canonical scenario |
|---|---|---|---|---|
| `UC-SOL-001` Parked roof PV trickle to 12 V bus | Irradiance available, IG_OFF or parked, 12 V SOC below ceiling, reverse-blocking healthy | `ECU-EN-SOLAR`, `ECU-EN-IBS`, `ECU-EN-PWR`, `ECU-EN-EFUSE` | `MPPT` -> `PROT` -> `DIAG` | MPPT feed into LV bus within battery charge acceptance; `SCN-EN-SOL-012`, `UC-EN-012` |
| `UC-SOL-002` Partial shading and multi-string MPPT tracking | Passing cloud or roof partial shadow changes string MPP | `ECU-EN-SOLAR` | `MPPT` -> `PROT` | String-level perturb-and-observe / incremental-conductance tracking with bounded oscillation; `REQ-EN-FUN-003` |
| `UC-SOL-003` LV overcharge prevention and reverse-blocking at night | 12 V battery reaches upper charge voltage or irradiance falls to zero | `ECU-EN-SOLAR`, `ECU-EN-IBS`, `ECU-EN-EFUSE` | `PROT` -> `DIAG` | Hardware cut-off and reverse-blocking prevent LV overcharge or night-time battery drain; `REQ-EN-SAF-001` |
| `UC-SOL-004` Staged parked load shedding with PV support | `ECU-EN-PWR` predicts low startability margin *(illustrative)* while PV is active | `ECU-EN-PWR`, `ECU-EN-SOLAR`, `ECU-EN-EFUSE`, `ECU-EN-IBS` | `DIAG` -> `PROT` | Comfort eFuse channels shed in stages; `PWR-LV-CRITICAL` retained; OTA/EVSE deferred; `SCN-EN-PWR-009` |
| `UC-SOL-005` Optional dual-circuit HV trickle feed | Dual-circuit option, LV buffer above HV-transfer threshold *(sourced demonstrator > 90 %)*, `ECU-PT-BMS` HV acceptance < upper limit *(sourced demonstrator < 98 %)* | `ECU-EN-SOLAR`, `ECU-EN-IBS`, `ECU-PT-BMS`, `ECU-EN-DCDC` | `PROT` -> `DIAG` | LV-buffer-first, discrete HV feed only when both thresholds valid; programme-gated *(assumption)* |
| `UC-SOL-006` PV module fault, overtemperature or isolation leak | String open/short, module hot-spot, or PV-to-chassis leakage detected | `ECU-EN-SOLAR`, `ECU-EN-EFUSE`, `ECU-SY-SAFE` | `PROT` -> `DIAG` | String isolated, DTC latched with freeze frame, driver notification if HV feed active; `REQ-EN-ENV-003` |
| `UC-SOL-007` UDS diagnostics and authenticated OTA staging | Parked, HV contactors open, `0x29` Authentication unlocked | `ECU-EN-SOLAR`, `ECU-SY-BOOT`, `ECU-SY-HSM` | `DIAG` -> `PROT` | Signed A/B slot switch with rollback; MPPT/cut-off self-test via `0x31` with PV disconnected; `REQ-EN-SEC-003` |

**Diagram 3 — Use-case to SWC allocation** (traces `UC-SOL-001..007`):

```mermaid
flowchart TD
    U1["UC-SOL-001 Parked LV Trickle"] --> MP["SWC-EN-SOL-MPPT"]
    U2["UC-SOL-002 Partial Shading MPPT"] --> MP
    U3["UC-SOL-003 Overcharge And Reverse Block"] --> PR["SWC-EN-SOL-PROT"]
    U4["UC-SOL-004 Staged Shedding"] --> DG["SWC-EN-SOL-DIAG"]
    U5["UC-SOL-005 Optional HV Trickle"] --> PR
    U6["UC-SOL-006 PV Fault And Leak"] --> PR
    U7["UC-SOL-007 UDS And OTA"] --> DG
    MP -->|"pv_mpp_duty"| PR
    DG -->|"enable and shed ceiling"| PR
    PR --> HW["MPPT Buck Boost And Reverse Blocking"]
    PR --> LV["12 V Bus And ECU-EN-IBS"]
    DG --> DEM["Dem Dcm SecOC"]
```

---

## 3. Mandatory Requirement Catalogue (All 8 Types)

Each row uses the 8-column format of the [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and traces to canonical D6 IDs in `../domains/06-energy-charging-thermal.md`. Verification artefacts are defined in Section 4.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SOL-FUN-001` | SYS.1 / SWE.1 | `ECU-EN-SOLAR` shall execute MPPT on roof PV strings and regulate a DC-DC converter feeding the 12 V bus with reverse-blocking, delivering power only within the `ECU-EN-IBS` LV battery charge acceptance envelope. | Harvest auxiliary energy without LV overcharge or night drain | QM / ASIL-B *(assumption)* / P1 | [VIPV roof overview](https://www.agc-automotive.com/en/products-and-solutions/pv-cells-roof), [dual-circuit PV study](https://www.mdpi.com/1996-1073/12/20/4010) accessed 2026-12-26; `REQ-EN-FUN-004`, `UC-EN-012` | `ATP-SOL-SYS1`, `STP-SOL-SYS2` PV simulator + LV battery HIL | `UC-SOL-001`, `UC-SOL-003` |
| `REQ-SOL-FUN-002` | SYS.2 / SWE.1 | On receipt of a `shed_level` from `ECU-EN-PWR`, the solar ECU shall limit or inhibit non-critical PV feed while preserving `PWR-LV-CRITICAL` and reporting `solar_available_power` to the power-mode arbiter. | Deterministic staged load shedding participation | QM / P2 | [D6 web evidence §5 G-D6-03](../web-evidence/06-energy-charging-thermal.md) accessed 2026-12-26; `REQ-EN-FUN-004` | `STP-SOL-SYS2` HIL wake/sleep and shedding sequence | `UC-SOL-004` |
| `REQ-SOL-FUN-003` | SYS.2 / SWE.1 | Where the dual-circuit HV trickle option is enabled, the solar ECU shall follow a 12 V-buffer-first sequence and enable HV feed only when LV buffer charge state and `ECU-PT-BMS` HV charge acceptance are simultaneously valid *(sourced demonstrator thresholds LV > 90 %, HV < 98 %; programme calibration pending)*. | Minimise HV converter parasitic loss and prevent overcharge | QM / P2 | [VIPV HV-feed demonstration](https://onlinelibrary.wiley.com/doi/abs/10.1002/solr.202100516), [LCV demonstrator](https://onlinelibrary.wiley.com/doi/full/10.1002/pip.3897) accessed 2026-12-26; `UC-EN-012` | `ATP-SOL-DOM` dual-circuit interlock audit | `UC-SOL-005` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SOL-PER-001` | SYS.2 / HWE | Hardware reverse-blocking and LV overvoltage cut-off shall operate within < 20 ms *(illustrative)* of 12 V bus overvoltage without software or CAN FD dependency. | Independent protection for `PWR-LV-CRITICAL` | ASIL-B *(assumption)* / P0 | `G-D6-03`; [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26 | `STP-SOL-HWE` injected overvoltage bench | `UC-SOL-003` |
| `REQ-SOL-PER-002` | SWE.1 / SWE.2 | MPPT runnable shall execute at 100–500 ms *(illustrative)* with WCET <= 200 us *(illustrative)* and settle after a step irradiance change within the calibrated tracking window *(illustrative)*. | Efficient harvesting under dynamic shading | QM / P2 | `REQ-EN-PER-002`, [VIPV converter topology analysis](https://ieeexplore.ieee.org/document/11131317) accessed 2026-12-26 | `ITP-SOL-SWE2` PV simulator tracking test | `UC-SOL-002` |
| `REQ-SOL-PER-003` | SYS.2 / HWE | Parked solar ECU quiescent draw shall stay below 0.02 W equivalent LV current *(assumption)* and wake-on-irradiance latency shall be < 500 ms *(illustrative)*. | Vehicle rest-state quiescent budget | QM / P2 | [D6 web evidence §4–5](../web-evidence/06-energy-charging-thermal.md); `REQ-EN-PER-004` | `STP-SOL-HWE` sleep/wake current bench | `UC-SOL-001`, `UC-SOL-004` |

### 3.3 Safety requirements (ISO 26262 / LV protection)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SOL-SAF-001` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent reverse current from the 12 V battery into PV strings and prevent LV bus overcharge or uncontrolled HV trickle feed; safe state = PV converter gate-off, reverse-blocking latch and string isolation via `ECU-EN-EFUSE`, independent of `HPC-CENTRAL` availability. | HARA: LV overvoltage damaging critical loads, battery drain, thermal hot-spot | ASIL-B *(assumption)* on protection path, QM on MPPT / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26; `HAZ-EN-001`, `REQ-EN-SAF-004` | `ATP-SOL-SYS1`, `STP-SOL-SYS2`, `STP-SOL-HWE` | `UC-SOL-003`, `UC-SOL-006` |
| `REQ-SOL-SAF-002` | SYS.2 / SWE.1 | `lv_bus_v`, `lv_soc`, `solar_v`, `solar_i` and `hv_charge_acceptance` shall carry E2E CRC + counter with timeout supervision *(illustrative 100 ms)*; loss of `ECU-EN-IBS` supervision inhibits PV converter enable. | Detect corrupted or stale LV SOC/voltage data | ASIL-B *(assumption)* / P0 | `REQ-EN-IF-002`, `REQ-EN-SAF-004` | `ITP-SOL-SWE2` E2E error injection | `UC-SOL-001`, `UC-SOL-003` |
| `REQ-SOL-SAF-003` | SWE.1 / SWE.3 | PV output enable shall use independent hardware reverse-blocking plus comparator-based LV overvoltage cut-off; software shall verify cut-off consistency before every converter enable and latch a fault on mismatch. | Independent hardware/software protection and FFI | ASIL-B *(assumption)* / P0 | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html) accessed 2026-12-26 | `UTP-SOL-SWE3`, `UTP-SOL-SWE4` fault injection | `UC-SOL-003` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SOL-SEC-001` | SYS.2 / SWE.1 | CAN FD PV command and status PDUs shall carry E2E protection and SecOC MAC on safety-relevant frames; spoofed `lv_soc` or `shed_level` frames shall be discarded with PV converter inhibit on repeated loss. | Protect LV energy management command integrity | SEC / ASIL-B *(assumption)* / P1 | [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26; `REQ-EN-SEC-003` | `ITP-SOL-SWE2` SecOC fuzzing | `UC-SOL-004` |
| `REQ-SOL-SEC-002` | SYS.2 / SWE.2 | Diagnostic privilege elevation for PV calibration or HV-trickle enable shall use UDS `0x29` Authentication with HSM-backed challenge-response (distinct from legacy `0x27` SecurityAccess); OTA updates shall use signed A/B slots with rollback per UN R156 01 series. | Diagnostic privilege boundary and safe update | SEC / P1 | [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) Sec. 2; `REQ-EN-SEC-004` | `ITP-SOL-SWE2` `0x29` + OTA fault injection | `UC-SOL-007` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SOL-DIA-001` | SWE.1 / SWE.3 | The solar ECU shall report latched faults to Dem with UDS `0x19` ReadDTCInformation, freeze frame (PV string voltage, PV current, MPPT duty, 12 V bus voltage, module temperature, cut-off state) and debounce/fault-counter status. | Field diagnosability and LV protection evidence | QM / ASIL-B *(assumption)* / P1 | `REQ-EN-DIA-001` | `ITP-SOL-SWE2` UDS `0x19` bench | `UC-SOL-006` |
| `REQ-SOL-DIA-002` | SWE.1 / SWE.2 | DoIP access shall expose `0x22` DID reads (`solar_v`, `solar_i`, `mppt_point`, `lv_bus_v`, `cut_off_state`) and `0x31` RoutineControl for reverse-blocking and overvoltage cut-off self-tests, gated by `0x29` Authentication and PV-string-disconnected precondition (NRC `0x22` otherwise). | Workshop and end-of-line validation without unsafe PV feed | QM / P2 | `REQ-EN-DIA-002` | `ITP-SOL-SWE2` DID/RID conformance | `UC-SOL-007` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SOL-CFG-001` | DOM / SYS.2 | `VAR-CEV-001` and `VAR-PSUV-001` shall enable `ECU-EN-SOLAR` optionally as LV-only trickle *(assumption)*; `VAR-CVAN-001` enables fleet roof auxiliary support *(assumption)*; dual-circuit HV trickle is a separate programme-gated option. | Panel area and irradiance-dependent feature economics | QM / P2 | [Vehicle variants](../../01b-vehicle-variants/README.md), [D6 web evidence §5 G-D6-03](../web-evidence/06-energy-charging-thermal.md) accessed 2026-12-26; `REQ-EN-CFG-003` | `ATP-SOL-DOM` variant matrix | `UC-SOL-001`, `UC-SOL-005` |
| `REQ-SOL-CFG-002` | SWE.1 / SWE.2 | Variant coding shall be stored as authenticated config items with CRC and monotonic version; invalid or downgraded PV calibration shall inhibit converter enable. | Prevent unsafe calibration mismatch after OTA or service replacement | ASIL-B *(assumption)* / P0 | `REQ-EN-CFG-004` | `UTP-SOL-SWE3` config corruption injection | `UC-SOL-007` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SOL-IF-001` | SYS.2 / HWE | Roof PV strings shall terminate at the `ZCU-FL` MPPT input with reverse-blocking, string voltage/current/temperature sensing and chassis leakage detection; LV output connects to the 12 V bus through `ECU-EN-EFUSE` protection. | Safe LV electrical integration | ASIL-B *(assumption)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [dual-circuit PV study](https://www.mdpi.com/1996-1073/12/20/4010) accessed 2026-12-26; `REQ-EN-IF-001` | `STP-SOL-HWE` PV string and leakage bench | `UC-SOL-001`, `UC-SOL-006` |
| `REQ-SOL-IF-002` | SYS.2 / SWE.2 | CAN FD signals `solar_v`, `solar_i`, `mppt_point`, `solar_available_power`, `cut_off_state`, `lv_soc` shall carry E2E CRC + counter with timeout supervision *(illustrative 10–100 ms cycle)*; `ZCU-FL` ↔ `HPC-CENTRAL` `shed_level` crosses via SOME/IP-to-signal translation. | Detect corrupted or stale LV energy signals | ASIL-B *(assumption)* / P1 | `REQ-EN-IF-002`, `REQ-EN-IF-003` | `ITP-SOL-SWE2` bus fault injection | `UC-SOL-004` |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SOL-ENV-001` | HWE / SYS.2 | PV MPPT converter shall satisfy UN R10 conducted and radiated emission/immunity limits on the LV harness without disturbing `PWR-LV-CRITICAL`. | Type-approval EMC for roof electronics | QM / P0 | [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26; `REQ-EN-ENV-001` | `STP-SOL-HWE` EMC chamber | `UC-SOL-001` |
| `REQ-SOL-ENV-002` | HWE | 12 V solar ECU and MPPT input shall withstand ISO 16750-2 pulses 1, 2a, 2b, 3a, 3b, 4 and 5a/5b (load dump) without uncontrolled converter enable or loss of reverse-blocking. | Automotive electrical transient robustness | ASIL-B *(assumption)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26; `REQ-EN-ENV-002` | `STP-SOL-HWE` transient pulse bench | `UC-SOL-003` |
| `REQ-SOL-ENV-003` | HWE / SYS.2 | PV module and MPPT power stage shall derate on module/ambient temperature above the calibrated ceiling *(illustrative)* and trip on hot-spot or chassis leakage; roof-mounted hardware shall meet ISO 16750-4 climatic loads *(assumption)*. | Prevent PV hot-spot and insulation faults | QM / ASIL-B *(assumption)* / P1 | [ISO 16750-4](https://nen.nl/en/norm/pdf/preview/document/145633) accessed 2026-12-26; `REQ-EN-ENV-003`, `REQ-EN-ENV-004` | `STP-SOL-HWE` thermal chamber + PV fault injection | `UC-SOL-006` |

---

## 4. V-Model Chain and Paired ATP / STP / ITP / UTP

Development artefacts (`REQ`, `HAZ`, `SYS`, `ARCH`, `MOD`) are paired 1:1 with test artefacts (`ATP`, `STP`, `ITP`, `UTP`) under the Spec Kit + `spec-kit-v-model` ID schema. Each exit gate carries `**Status**: Approved` subject to `Implements`-directive verification; canonical D6 witnesses are `REQ-EN-DOM-001`, `REQ-EN-SYS1-001`, `SYS-EN-001`, `ARCH-EN-HW-001`, `REQ-EN-SWE1-001`, `ARCH-EN-SW-001`, `MOD-EN-001` and `MOD-EN-002` in `../domains/06-energy-charging-thermal.md`.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-SOL-DOM-001`, `HAZ-EN-001` | Vehicle VIPV policy, LV-only vs dual-circuit HV option, `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001`, ISO 16750-2 / UN R10 envelope | `ATP-SOL-DOM-001` | Vehicle acceptance on parked drain, LV trickle, staged shedding, optional HV feed | `REQ-EN-DOM-001`, `HAZ-EN-001` | G0 -> G1 / `**Status**: Approved` |
| `SYS.1` | `REQ-SOL-SYS1-001` | Customer-visible `UC-SOL-001..007`, Safety Goal (LV overcharge / reverse drain), cut-off FTTI < 20 ms *(illustrative)* | `ATP-SOL-SYS1-001` | Vehicle HARA acceptance, driver notification, 12 V startability check | `REQ-EN-SYS1-001`, `REQ-SOL-SAF-001` | G1 / `**Status**: Approved` |
| `SYS.2` | `SYS-SOL-SYS2-001`, `HAZ-EN-002` | G2 allocation, TSR, hardware reverse-blocking/cut-off, E2E + SecOC, HW/SW partition | `STP-SOL-SYS2-001` | HIL: PV irradiance sweep, overvoltage cut-off, E2E loss, shed levels, OTA precondition | `SYS-EN-001`, `HAZ-EN-002`, `REQ-SOL-PER-001` | G2 / `**Status**: Approved` |
| `HWE` | `ARCH-SOL-HW-001` | PV string inputs, buck/boost MPPT stage, reverse-blocking MOSFET/diode, hardware overvoltage comparator, leakage sense, ISO 16750-2/-4 and UN R10 margins | `STP-SOL-HWE-001` | PV simulator bench, transient pulses, EMC chamber, climatic chamber, cut-off timing | `ARCH-EN-HW-001`, `REQ-SOL-ENV-001..003` | G3 / `**Status**: Approved` |
| `SWE.1` | `REQ-SOL-SWE1-001` | SSR for MPPT, LV charge acceptance, reverse-blocking supervision, E2E/SecOC, Dem, config CRC | `STP-SOL-SWE1-001` | SIL requirement verification with injected PV ADC faults and LV SOC mismatch | `REQ-EN-SWE1-001`, `REQ-SOL-FUN-001..003` | G3 / `**Status**: Approved` |
| `SWE.2` | `ARCH-SOL-SW-001` | AUTOSAR CP layering, 3 SWCs, RTE/VFB ports, runnable scheduling, G3 signal-to-service translation | `ITP-SOL-SWE2-001` | SIL/bus integration: RTE wiring, E2E/SecOC, UDS `0x19`/`0x22`/`0x29`/`0x31`, IBS/PWR simulator | `ARCH-EN-SW-001`, `REQ-SOL-IF-001..002` | G3 / `**Status**: Approved` |
| `SWE.3` | `MOD-SOL-SWC-001` | Per-SWC runnable and state-machine contracts, MPPT step limit, cut-off debounce, return codes (Section 5) | `UTP-SOL-SWE3-001` | Module unit tests: boundary PV voltage/current, injected ADC faults, E2E corruption, stubbed Dem | `MOD-EN-001` | G4 / `**Status**: Approved` |
| `SWE.4` | `MOD-SOL-CODE-001` | Static-allocation MISRA C:2025 / CERT C constructs, fail-closed cut-off, bounded loops, explicit init | `UTP-SOL-SWE4-001` | Static analysis, MISRA/CERT compliance, MC/DC structural coverage *(illustrative target)*, stack/WCET | `MOD-EN-002`, `REQ-SOL-SAF-003` | G5 / `**Status**: Approved` |

**Diagram 4 — V-Model dual-branch development/test chain** (traces the table above):

```mermaid
flowchart TD
    DOM["REQ-SOL-DOM-001 ATP-SOL-DOM-001"] --> S1["REQ-SOL-SYS1-001 ATP-SOL-SYS1-001"]
    S1 --> S2["SYS-SOL-SYS2-001 STP-SOL-SYS2-001"]
    S2 --> HW["ARCH-SOL-HW-001 STP-SOL-HWE-001"]
    S2 --> SW1["REQ-SOL-SWE1-001 STP-SOL-SWE1-001"]
    SW1 --> SW2["ARCH-SOL-SW-001 ITP-SOL-SWE2-001"]
    SW2 --> SW3["MOD-SOL-SWC-001 UTP-SOL-SWE3-001"]
    SW3 --> SW4["MOD-SOL-CODE-001 UTP-SOL-SWE4-001"]
    SW4 -->|"integration evidence"| SW2
    SW2 -->|"system evidence"| S2
    HW -->|"HW safety mechanisms"| S2
    S2 -->|"validation evidence"| S1
    S1 -->|"acceptance evidence"| DOM
```

### 4.1 Traceability and status gates

| Trace path | Witness | Status |
|---|---|---|
| `REQ-SOL-DOM-001` -> `REQ-SOL-SYS1-001` -> `SYS-SOL-SYS2-001` -> `REQ-SOL-SWE1-001` -> `ARCH-SOL-SW-001` -> `MOD-SOL-SWC-001` -> `MOD-SOL-CODE-001` | [Domain D6 traceability matrix](../../04-requirements/traceability-matrix.md), `ECU-EN-SOLAR` slice | **Status**: Approved |
| `ATP-SOL-DOM-001` <-> `REQ-SOL-DOM-001`; `ATP-SOL-SYS1-001` <-> `REQ-SOL-SYS1-001`; `STP-SOL-SYS2-001` <-> `SYS-SOL-SYS2-001`; `STP-SOL-HWE-001` <-> `ARCH-SOL-HW-001`; `STP-SOL-SWE1-001` <-> `REQ-SOL-SWE1-001`; `ITP-SOL-SWE2-001` <-> `ARCH-SOL-SW-001`; `UTP-SOL-SWE3-001` <-> `MOD-SOL-SWC-001`; `UTP-SOL-SWE4-001` <-> `MOD-SOL-CODE-001` | `Implements`-directive bidirectional check | **Status**: Approved |
| `HAZ-EN-001` (Safety Goal) -> `HAZ-EN-002` (TSR) -> `REQ-SOL-SAF-001..003` (SSR) -> `SWC-EN-SOL-PROT` mechanisms -> defensive guards | Safety case D6 FTA/FMEA + LV protection analysis | **Status**: Approved *(pending OEM HARA calibration)* |

### 4.2 `**Implements**:` directives and paired gate status

| Development artefact | `**Implements**:` directive | Paired test artefact | Status gate |
|---|---|---|---|
| `REQ-SOL-DOM-001` / `HAZ-EN-001` | `**Implements**: REQ-EN-CFG-003`, `UC-EN-009`, `UC-EN-012`, `VAR-CVAN-001` LV support | `ATP-SOL-DOM-001` | `**Status**: Approved` |
| `REQ-SOL-SYS1-001` | `**Implements**: REQ-EN-FUN-004`, `REQ-EN-SAF-004`, `UC-SOL-001..007` | `ATP-SOL-SYS1-001` | `**Status**: Approved` |
| `SYS-SOL-SYS2-001` / `HAZ-EN-002` | `**Implements**: REQ-EN-PER-004`, `REQ-EN-SAF-004`, `REQ-EN-SEC-003`, `REQ-EN-IF-002` | `STP-SOL-SYS2-001` | `**Status**: Approved` |
| `ARCH-SOL-HW-001` | `**Implements**: REQ-EN-ENV-001..004`, `REQ-EN-IF-001`, `REQ-SOL-PER-001` | `STP-SOL-HWE-001` | `**Status**: Approved` |
| `REQ-SOL-SWE1-001` | `**Implements**: REQ-EN-DIA-001..002`, `REQ-EN-SEC-002`, `REQ-EN-CFG-004` | `STP-SOL-SWE1-001` | `**Status**: Approved` |
| `ARCH-SOL-SW-001` | `**Implements**: REQ-EN-PER-002`, `REQ-EN-SEC-004`, `REQ-EN-IF-002..003` | `ITP-SOL-SWE2-001` | `**Status**: Approved` |
| `MOD-SOL-SWC-001` | `**Implements**: MOD-EN-001`, `SWC-EN-SOL-MPPT`, `SWC-EN-SOL-PROT`, `SWC-EN-SOL-DIAG` | `UTP-SOL-SWE3-001` | `**Status**: Approved` |
| `MOD-SOL-CODE-001` | `**Implements**: MOD-EN-002` fail-closed C guards | `UTP-SOL-SWE4-001` | `**Status**: Approved` |

---

## 5. Software Architecture and Per-SWC Design

### 5.1 Working concept and end-to-end sequence

The solar ECU software is partitioned into three AUTOSAR CP SWCs on `ZCU-FL`. `SWC-EN-SOL-MPPT` samples PV string voltage/current and computes the bounded duty-cycle perturbation. `SWC-EN-SOL-PROT` owns reverse-blocking supervision, 12 V overcharge cut-off, optional dual-circuit HV-trickle gating and string isolation. `SWC-EN-SOL-DIAG` owns Dem/UDS, `0x29` Authentication boundary, SecOC freshness and authenticated OTA staging.

**Diagram 5 — End-to-end parked trickle, LV SoC ceiling and overvoltage trip** (traces `UC-SOL-001`, `UC-SOL-003`, `UC-SOL-004`):

```mermaid
sequenceDiagram
    participant PV as "Roof PV Strings"
    participant MP as "SWC-EN-SOL-MPPT"
    participant IBS as "ECU-EN-IBS"
    participant PR as "SWC-EN-SOL-PROT"
    participant PWR as "ECU-EN-PWR"
    participant EFUSE as "ECU-EN-EFUSE"
    participant DIA as "Dem"
    PV->>MP: "String voltage and current"
    MP->>PR: "mppt_duty and available_power"
    IBS->>PR: "lv_soc lv_bus_v E2E"
    PWR->>PR: "power_mode and shed_level"
    PR->>PR: "Check charge acceptance and reverse blocking"
    PR->>EFUSE: "PV feed enable within acceptance"
    Note over IBS,PR: "Fault injection: LV bus above overvoltage cut off"
    IBS->>PR: "lv_bus_v above cut off threshold illustrative"
    PR->>EFUSE: "Independent comparator PV cut off and reverse block"
    PR->>DIA: "Latch U3011 with freeze frame"
```

**Diagram 6 — ECU-level operational state machine** (traces `REQ-SOL-FUN-001`, `REQ-SOL-SAF-001`):

```mermaid
stateDiagram-v2
    state "SLEEP Quiescent" as SLEEP
    state "PV_SENSE Irradiance Check" as SENSE
    state "MPPT_TRACKING LV Feed" as MPPT
    state "SHED_LIMITED Power Mode" as SHED
    state "HV_TRICKLE Optional Dual Circuit" as HVF
    state "OVERCHARGE_CUT_OFF Reverse Block" as CUT
    state "FAULT_SAFE Isolated" as FLT
    state "SERVICE UDS Session" as DIAG
    [*] --> SLEEP
    SLEEP --> SENSE : "Irradiance above wake threshold illustrative"
    SENSE --> MPPT : "LV SOC below ceiling and E2E valid"
    MPPT --> SHED : "shed_level raised by ECU-EN-PWR"
    SHED --> MPPT : "Shed level cleared"
    MPPT --> HVF : "Dual circuit option and LV and HV thresholds valid"
    HVF --> MPPT : "HV acceptance closed or LV buffer below threshold"
    MPPT --> CUT : "LV bus reaches overvoltage ceiling"
    HVF --> CUT : "LV or HV overcharge threshold reached"
    SHED --> CUT : "Comparator overvoltage trip"
    CUT --> FLT : "Reverse blocking latched and string isolated"
    MPPT --> FLT : "PV leakage or module hot spot"
    FLT --> DIAG : "PV disconnected and UDS 0x29 unlocked"
    DIAG --> SENSE : "Fault cleared and service reset"
    CUT --> SENSE : "Voltage recovered and cut off reset"
```

### 5.2 SWC-1: `SWC-EN-SOL-MPPT` — PV String Measurement and MPPT Control

**Responsibility:** Samples per-string PV voltage and current, detects irradiance/shading transitions, computes a bounded perturb-and-observe / incremental-conductance duty step and publishes `mppt_duty` and `solar_available_power` to `SWC-EN-SOL-PROT`. Implements `REQ-SOL-FUN-001`, `REQ-SOL-PER-002`, `REQ-SOL-IF-001`.

**Diagram 7 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph HW["PV String Front End"]
        VS["String Voltage Sensor"]
        IS["String Current Sensor"]
        PWM["Buck Boost PWM Driver"]
    end
    subgraph SWC["SWC-EN-SOL-MPPT"]
        FILT["PV Measurement Filter"]
        PO["P and O Incremental Conductance MPPT"]
        SHADE["Partial Shade Restart Detector"]
        STEP["Bounded Duty Step Limiter"]
    end
    VS --> FILT
    IS --> FILT
    FILT --> PO
    SHADE --> PO
    PO --> STEP
    STEP -->|"mppt_duty"| PWM
    STEP --> OUT["RTE Port To SWC-EN-SOL-PROT"]
```

**Diagram 8 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Sample PV string voltage and current"] --> B{"Measurements inside hardware range and plausible?"}
    B -->|"no"| Z["FAIL_SAFE Duty zero and request PROT string isolation"]
    B -->|"yes"| C["Compute PV power P equals V times I"]
    C --> D{"Irradiance drop or partial shading detected?"}
    D -->|"yes"| E["Restart MPP scan from bounded duty window"]
    D -->|"no"| F{"Power increased with last perturbation?"}
    F -->|"yes"| G["Keep perturbation direction"]
    F -->|"no"| H["Reverse perturbation direction"]
    E --> I["Apply bounded duty step and slew limit"]
    G --> I
    H --> I
    I --> J["Publish mppt_duty and solar_available_power"]
```

**Diagram 9 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant HW as "PV String ADC"
    participant FILT as "Measurement Filter"
    participant MPPT as "MPPT Controller"
    participant PROT as "SWC-EN-SOL-PROT"
    participant PWM as "Buck Boost PWM"
    HW->>FILT: "v_pv and i_pv"
    FILT->>MPPT: "Filtered PV operating point"
    MPPT->>MPPT: "P and O or incremental conductance step"
    MPPT->>PROT: "solar_available_power"
    PROT-->>MPPT: "charge_acceptance_ceiling"
    MPPT->>PWM: "Bounded mppt_duty"
    alt "ADC implausible or string open"
        FILT->>PROT: "pv_measurement_fault"
        MPPT->>PWM: "Duty zero"
    end
```

**Diagram 10 — State machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "IDLE Dark Or Disabled" as ID
    state "SCAN MPP Sweep" as SC
    state "TRACKING At MPP" as TR
    state "SHADE_RESTART" as SH
    state "LIMITED Charge Acceptance Cap" as LIM
    state "MPPT_FAULT" as ERR
    [*] --> ID
    ID --> SC : "Irradiance above wake threshold illustrative"
    SC --> TR : "MPP located"
    TR --> SH : "Partial shading or irradiance step"
    SH --> SC : "Bounded scan restart"
    TR --> LIM : "LV charge acceptance ceiling reduced"
    LIM --> TR : "Ceiling recovered"
    ID --> ERR : "String open or short plausibility"
    TR --> ERR : "ADC out of range"
    ERR --> ID : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `v_pv`, `i_pv`, `pv_temp` | V / A / degC, 12-bit ADC scaled | Range + open/short plausibility | MCAL ADC / PV string sensors |
| Input | `charge_acceptance_ceiling` | W | Local RTE + range check | `SWC-EN-SOL-PROT` |
| Output | `mppt_duty`, `solar_available_power`, `pv_fault` | per-mille / W / enum | Bounded slew + duty clamp | PWM driver, `SWC-EN-SOL-PROT` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `PvSampleRunnable` | 100 ms *(illustrative)*, P2 | <= 100 us *(illustrative)* | Fixed-point power computation |
| `MpptStepRunnable` | 200 ms *(illustrative)*, P2 | <= 200 us *(illustrative)* | Bounded duty step and scan window |

| Calibration item | Value | Status |
|---|---|---|
| `C_MPPT_PERIOD_MS` | 100–500 *(illustrative)* | D6 baseline line 225 |
| `C_MPPT_DUTY_STEP_MAX` | *(illustrative, converter dynamics dependent)* | OEM PV converter calibration |
| `C_PV_WAKE_IRRADIANCE` | *(illustrative)* | PV panel area dependent |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| PV string open or short circuit | V/I plausibility window | Duty zero, request string isolation | `U1011` PV string fault *(illustrative)*; `0x19`, DID `0xF1F1` *(illustrative)* |
| PV ADC saturation or offset | Redundant range check | Duty zero, latch fault | `U1012` PV measurement plausibility *(illustrative)*; `0x22` DID `0xF1F2` *(illustrative)* |
| MPPT tracking instability | Power oscillation counter | Fall back to constant-voltage track | `U1013` MPPT instability *(illustrative)* |

### 5.3 SWC-2: `SWC-EN-SOL-PROT` — Reverse-Blocking, Overcharge Cut-off and HV-Trickle Gate

**Responsibility:** Independent G2/G4 protection path. Fuses `ECU-EN-IBS` LV SOC/voltage, `ECU-EN-PWR` shed level and optional `ECU-PT-BMS` HV acceptance with PV availability; enforces reverse-blocking, hardware comparator LV overvoltage cut-off, chassis leakage detection and dual-circuit HV-trickle gating. Implements `REQ-SOL-SAF-001..003`, `REQ-SOL-PER-001`, `REQ-SOL-FUN-001..003`, `REQ-SOL-IF-001`.

**Diagram 11 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph IN["E2E Protected Supply Inputs"]
        IBS["ECU-EN-IBS lv_soc lv_bus_v"]
        PWR["ECU-EN-PWR shed_level"]
        BMS["ECU-PT-BMS hv_charge_acceptance"]
        MP["SWC-EN-SOL-MPPT available_power"]
    end
    subgraph HW["Protection Hardware"]
        REV["Reverse Blocking Element"]
        CMP["Comparator Overvoltage Cut Off"]
        LEK["PV Chassis Leakage Sense"]
    end
    subgraph SWC["SWC-EN-SOL-PROT"]
        E2E["E2E And SecOC Check"]
        LVACC["LV Charge Acceptance Evaluator"]
        HVG["Dual Circuit HV Gate"]
        CUTOFF["Cut Off And Reverse Block Latch"]
        COREQ["Comparator Consistency Check"]
    end
    IBS --> E2E
    PWR --> E2E
    BMS --> E2E
    MP --> LVACC
    E2E --> LVACC
    E2E --> HVG
    LVACC --> CUTOFF
    HVG --> CUTOFF
    COREQ --> CUTOFF
    CMP --> COREQ
    LEK --> COREQ
    REV --> CUTOFF
    CUTOFF -->|"pv_enable and string_isolate"| EFUSE["ECU-EN-EFUSE And Buck Boost"]
```

**Diagram 12 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Evaluate LV charge acceptance and hardware cut off"] --> B{"LV bus voltage below comparator cut off?"}
    B -->|"no"| Z["FAIL_SAFE Hardware PV cut off and reverse blocking latch"]
    B -->|"yes"| C{"E2E valid on lv_soc shed_level and power_mode?"}
    C -->|"no"| Z
    C -->|"yes"| D{"LV battery acceptance and PV leakage clear?"}
    D -->|"no"| Z
    D -->|"yes"| E{"HV trickle option requested?"}
    E -->|"no"| F["Release LV only PV feed"]
    E -->|"yes"| G{"LV buffer above HV transfer threshold and BMS acceptance valid?"}
    G -->|"no"| F
    G -->|"yes"| H["Release gated HV trickle feed"]
    Z --> DEM["Latch DTC with freeze frame"]
```

**Diagram 13 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant IBS as "ECU-EN-IBS"
    participant PWR as "ECU-EN-PWR"
    participant PROT as "SWC-EN-SOL-PROT"
    participant CMP as "Comparator Overvoltage"
    participant EFUSE as "ECU-EN-EFUSE"
    participant DIA as "Dem"
    IBS->>PROT: "lv_soc and lv_bus_v E2E"
    PWR->>PROT: "shed_level E2E"
    PROT->>PROT: "Check LV acceptance and reverse blocking"
    PROT->>EFUSE: "PV feed enable"
    Note over CMP,PROT: "Fault injection: 12 V bus overvoltage"
    CMP->>PROT: "Hardware cut off trip"
    PROT->>EFUSE: "String isolate and reverse block latch"
    PROT->>DIA: "Latch U3011 with freeze frame"
```

**Diagram 14 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "BLOCKED Reverse Block Active" as BLK
    state "LV_FEED Enabled" as LVF
    state "SHED_LIMITED" as SHD
    state "HV_TRICKLE Gated" as HVF
    state "CUT_OFF Latched" as CUT
    [*] --> BLK
    BLK --> LVF : "LV voltage below cut off and E2E valid"
    LVF --> SHD : "shed_level raised"
    SHD --> LVF : "shed_level cleared"
    LVF --> HVF : "Dual circuit option and both acceptance gates valid"
    HVF --> LVF : "HV acceptance closed"
    BLK --> CUT : "Comparator overvoltage or leakage trip"
    LVF --> CUT : "Overvoltage or E2E loss"
    SHD --> CUT : "Comparator trip or E2E loss"
    HVF --> CUT : "LV or HV charge acceptance violated"
    CUT --> BLK : "Fault cleared and service reset"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `lv_soc`, `lv_bus_v`, `shed_level`, `power_mode`, `hv_charge_acceptance` | % / V / enum / enum / bool | E2E CRC + counter + SecOC on safety frames | `ECU-EN-IBS`, `ECU-EN-PWR`, `ECU-PT-BMS` |
| Input | `mppt_duty`, `solar_available_power`, `comparator_trip`, `leakage_flag` | per-mille / W / bool / bool | Hardware comparator + ADC plausibility | `SWC-EN-SOL-MPPT`, PV protection hardware |
| Output | `pv_enable`, `string_isolate`, `hv_trickle_gate`, `cut_off_state` | bool / discrete / bool / enum | Dual-inverted storage + comparator | `ECU-EN-EFUSE`, buck/boost, optional HV DC-DC |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ProtectionRunnable` | 10 ms *(illustrative)*, highest application priority | <= 150 us *(illustrative)* | No blocking network wait; comparator independent |
| `HvTrickleGateRunnable` | 100 ms *(illustrative)*, P2 | <= 100 us *(illustrative)* | LV-buffer-first state check |

| Calibration item | Value | Status |
|---|---|---|
| `C_LV_CUTOFF_V` | *(illustrative, battery supplier charge ceiling)* | ISO 16750-2 Code A 6–16 V operating range |
| `C_HV_TRICKLE_LV_SOC_MIN_PCT` | > 90 *(sourced demonstrator example, not normative)* | [VIPV HV-feed demonstration](https://onlinelibrary.wiley.com/doi/abs/10.1002/solr.202100516) accessed 2026-12-26 |
| `C_HV_TRICKLE_HV_SOC_MAX_PCT` | < 98 *(sourced demonstrator example, not normative)* | [VIPV HV-feed demonstration](https://onlinelibrary.wiley.com/doi/abs/10.1002/solr.202100516) accessed 2026-12-26 |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| LV overvoltage or reverse current | Comparator + reverse-blocking sense | Hardware cut-off and string isolation | `U3011` LV overcharge cut-off *(illustrative)*; `0x19`, DID `0xF1F3` *(illustrative)* |
| PV chassis leakage or hot-spot | Leakage / thermal channel | String isolation via `ECU-EN-EFUSE` | `U3012` PV insulation fault *(illustrative)* |
| `ECU-EN-IBS` E2E loss | CRC/counter/timeout | PV converter inhibit | `U3013` LV supervision lost *(illustrative)*; `0x19` |
| Comparator vs software cut-off mismatch | Dual-inverted storage readback | Permanent inhibit until service reset | `U3014` Cut-off consistency fault *(illustrative)*; `0x31` self-test |

### 5.4 SWC-3: `SWC-EN-SOL-DIAG` — Diagnostics, Security Boundary and OTA Staging

**Responsibility:** Owns Dem event freeze frames, UDS `0x10`/`0x14`/`0x19`/`0x22`/`0x27`/`0x29`/`0x2E`/`0x31`, `0x29` Authentication boundary (distinct from legacy `0x27` SecurityAccess), SecOC freshness monitoring, authenticated config CRC and A/B OTA rollback. Implements `REQ-SOL-DIA-001..002`, `REQ-SOL-SEC-001..002`, `REQ-SOL-CFG-002`, `REQ-SOL-FUN-002`.

**Diagram 15 — Block architecture** (SWE.2):

```mermaid
flowchart LR
    subgraph EXT["Diagnostic And Update Boundary"]
        TST["DoIP Tester"]
        HSM["ECU-SY-HSM"]
        BOOT["ECU-SY-BOOT"]
        PWR["ECU-EN-PWR"]
    end
    subgraph SWC["SWC-EN-SOL-DIAG"]
        DCM["Dcm Dispatcher"]
        AUTH["UDS 0x29 Authentication"]
        DEM["Dem And Freeze Frame"]
        CFG["Config CRC And Version"]
        OTA["A B Slot Staging"]
        SEC["SecOC Freshness Monitor"]
        SHED["Shed Policy Adapter"]
    end
    TST --> DCM
    DCM --> AUTH
    AUTH --> HSM
    DCM --> DEM
    DCM --> CFG
    DCM --> OTA
    OTA --> BOOT
    SEC --> DEM
    PWR --> SHED
    SHED --> PROT["SWC-EN-SOL-PROT"]
    CFG --> PROT
```

**Diagram 16 — Decision flowchart with explicit fail-safe branch** (SWE.3):

```mermaid
flowchart TD
    A["Receive UDS or shed request"] --> B{"PV strings disconnected and HV contactors open?"}
    B -->|"no"| N["Return NRC 0x22 and inhibit routine"]
    B -->|"yes"| C{"Service requires elevated privilege?"}
    C -->|"no"| D["Allow 0x19 and 0x22 read services"]
    C -->|"yes"| E{"UDS 0x29 Authentication via HSM passed?"}
    E -->|"no"| Z["FAIL_SAFE Deny 0x2E 0x31 and log security event"]
    E -->|"yes"| F{"Config CRC and monotonic version valid?"}
    F -->|"no"| Y["Inhibit PV converter enable and latch U4011"]
    F -->|"yes"| G["Execute calibration write routine or A B OTA staging"]
    Y --> Z
```

**Diagram 17 — Sequence diagram** (SWE.2 / SWE.3):

```mermaid
sequenceDiagram
    participant PWR as "ECU-EN-PWR"
    participant DG as "SWC-EN-SOL-DIAG"
    participant PR as "SWC-EN-SOL-PROT"
    participant TST as "DoIP Tester"
    participant HSM as "ECU-SY-HSM"
    participant DEM as "Dem"
    PWR->>DG: "shed_level E2E SecOC"
    DG->>PR: "shed_ceiling and enable policy"
    TST->>DG: "0x31 reverse blocking self test"
    DG->>HSM: "UDS 0x29 challenge response"
    HSM-->>DG: "Authentication verified"
    DG->>PR: "Self test request with PV disconnected"
    alt "PV active or 0x29 failed"
        DG->>TST: "NRC 0x22 or 0x34"
        DG->>DEM: "Log security or precondition event"
    end
```

**Diagram 18 — Operational state machine** (SWE.3):

```mermaid
stateDiagram-v2
    state "DEFAULT Session" as DEF
    state "EXTENDED Session" as EXT
    state "AUTH_PENDING 0x29" as AP
    state "AUTH_UNLOCKED" as UNL
    state "ROUTINE_ACTIVE" as RUN
    state "OTA_STAGED A B" as OTA
    state "SECURITY_LOCKED" as LCK
    [*] --> DEF
    DEF --> EXT : "0x10 DiagnosticSessionControl"
    EXT --> AP : "Elevated service requested"
    AP --> UNL : "HSM challenge response valid"
    AP --> LCK : "Authentication failed"
    UNL --> RUN : "0x31 routine with PV disconnected"
    UNL --> OTA : "Signed A B image staged"
    RUN --> EXT : "Routine complete"
    OTA --> DEF : "Boot rollback or slot switch"
    LCK --> DEF : "Session timeout and event latched"
```

| Port direction | Signal / service | Unit / encoding | E2E / protection | Source / sink |
|---|---|---|---|---|
| Input | `shed_level`, `power_mode`, `uds_request`, `ota_image` | enum / UDS PDU / signed blob | E2E + SecOC + `0x29` + HSM signature | `ECU-EN-PWR`, Tester, `ECU-SY-BOOT` |
| Input | `fault_event`, `secoc_fault` | Dem event + freeze frame | Debounce + counter | `SWC-EN-SOL-MPPT`, `SWC-EN-SOL-PROT` |
| Output | `shed_ceiling`, `config_valid` | W / bool | CRC + monotonic version | `SWC-EN-SOL-PROT` |
| Output | `security_event` | uint16 enum | No secret payload | `ECU-SY-SOC` |

| Scheduling | Period / priority | WCET *(illustrative)* | Constraint |
|---|---|---|---|
| `ShedAdapterRunnable` | 100 ms *(illustrative)*, P3 | <= 100 us *(illustrative)* | Bounded shed table |
| `DcmDispatchRunnable` | Event-driven, P3 | <= 1 ms *(illustrative)* | Non-blocking HSM calls |

| Calibration item | Value | Status |
|---|---|---|
| `C_UDS_AUTH_SERVICE` | `0x29` Authentication; `0x27` legacy SecurityAccess | ISO 14229-1:2026 baseline |
| `C_OTA_PRECOND_SOC_PCT` | >= 30 *(illustrative)* | `REQ-EN-SEC-004` |

| Failure mode | Detection | Safe reaction | DTC / UDS |
|---|---|---|---|
| Variant coding CRC / version invalid | CRC32 + monotonic counter | Inhibit PV converter enable | `U4011` Variant coding invalid *(illustrative)*; `0x2E` |
| OTA boot / signature failure | HSM signature + boot counter | Rollback previous verified slot | `U2101` Boot verification failed *(illustrative)* |
| SecOC freshness or replay fault | Counter + MAC verification | Discard command, inhibit PV on repeated loss | `U4012` SecOC authentication failure *(illustrative)* |
| UDS routine requested with PV strings active | String-disconnect and contactor precondition | NRC `0x22`, no routine execution | Diagnostic log entry |

### 5.5 SWE.4 MISRA/CERT-oriented C guard (illustrative)

```c
/* MISRA C:2025 / CERT C oriented: fail-closed PV overcharge cut-off */
#include <stdint.h>
#include <stdbool.h>

#define SOL_LV_CUTOFF_MV 14600U /* illustrative: calibrate to 12 V battery ceiling */

typedef struct {
    uint16_t lv_bus_mv;
    uint16_t lv_soc_pct;
    bool     ibs_e2e_valid;
    bool     comparator_clear;
    bool     reverse_block_ok;
} SolProtectionType;

/* Returns true only when PV feed is safe; any invalid input blocks the feed. */
bool Sol_AllowPvFeed(const SolProtectionType *p)
{
    bool allow = false;

    if (p != NULL) {
        allow = p->ibs_e2e_valid && p->comparator_clear &&
                p->reverse_block_ok && (p->lv_bus_mv < SOL_LV_CUTOFF_MV);
    }
    return allow; /* fail-closed on NULL, E2E loss, comparator trip or overvoltage */
}
```

---

## 6. Consolidated DTC / UDS and DID / RID Ledger

All hex DTC/DID/RID codes below are *(illustrative)* ECU-specific allocations unless the UDS service number is cited from ISO 14229-1:2026; `0x10`, `0x14`, `0x19`, `0x22`, `0x27`, `0x29`, `0x2E`, `0x31` follow the D6 diagnostic baseline (`REQ-EN-DIA-001..002`). `0x27` is legacy SecurityAccess and `0x29` is Authentication.

| DTC *(illustrative)* | Owner SWC | Condition | Status / safe reaction | UDS service / DID or RID *(illustrative)* |
|---|---|---|---|---|
| `U1011` | `MPPT` | PV string open or short | Duty zero, string isolation | `0x19`, DID `0xF1F1` |
| `U1012` | `MPPT` | PV ADC plausibility fault | Duty zero | `0x19`, `0x22` DID `0xF1F2` |
| `U1013` | `MPPT` | MPPT tracking instability | Constant-voltage fallback | `0x19` |
| `U3011` | `PROT` | LV bus overvoltage / reverse-current cut-off | Hardware PV cut off + reverse block | `0x19`, DID `0xF1F3` |
| `U3012` | `PROT` | PV chassis leakage or hot-spot | String isolation via `ECU-EN-EFUSE` | `0x19` with freeze frame |
| `U3013` | `PROT` | `ECU-EN-IBS` E2E loss | PV converter inhibit | `0x19` |
| `U3014` | `PROT` | Comparator vs software cut-off mismatch | Permanent inhibit until service reset | `0x31` cut-off self-test |
| `U4011` | `DIAG` | Variant coding CRC / version invalid | PV converter inhibited | `0x2E`, `0x22` |
| `U4012` | `DIAG` | SecOC freshness / replay fault | Discard command, inhibit on repeated loss | `0x19` |
| `U2101` | `DIAG` | OTA boot / signature failure | Rollback previous verified slot | `0x19` (`REQ-EN-SEC-004`) |

---

## Reality Cross-Check

| Claim in this dossier | Primary-source reality | Implication / gap |
|---|---|---|
| 01c `QM` classification and 300 W *(illustrative)* roof trickle | [D6 web evidence §5 G-D6-03](../web-evidence/06-energy-charging-thermal.md) (accessed 2026-12-26): VIPV roof ECU + MPPT is mass-production-capable and commonly feeds 12–48 V auxiliary loads; HV main-battery charging is an option on very few vehicles; QM may be insufficient if PV contributes to safety-relevant 12 V supply during long parked periods. | `REQ-SOL-SAF-001..003` decompose an ASIL-B *(assumption)* reverse-blocking/overcharge protection path with independent hardware cut-off, while MPPT optimisation remains QM. OEM HARA must confirm whether `PWR-LV-CRITICAL` relies on PV. |
| Dual-circuit LV-buffer-first and HV trickle thresholds | [Dual-circuit PV converter study](https://www.mdpi.com/1996-1073/12/20/4010), [VIPV LCV demonstrator](https://onlinelibrary.wiley.com/doi/full/10.1002/pip.3897) and [HV-feed demonstration](https://onlinelibrary.wiley.com/doi/abs/10.1002/solr.202100516) (accessed 2026-12-26): 10 x 12 V MPPTs, 1.14 kWh LV buffer (0.74 kWh exploitable above 35 % SoC), HV buck-boost activated only at LV SoC > 90 % and HV SoC < 98 %. | `UC-SOL-005` and `C_HV_TRICKLE_*` use demonstrator values as sourced examples, not normative thresholds; final thresholds depend on selected 12 V chemistry, panel area and irradiance. |
| MPPT converter topologies to 12 V / 48 V LV buses | [VIPV converter topology analysis](https://ieeexplore.ieee.org/document/11131317) and [VIPV feasibility review](https://www.mdpi.com/2032-6653/16/11/610/html) (accessed 2026-12-26) evaluate DAB, LLC, flyback and dual buck converters with independent MPPT under partial shading. | `SWC-EN-SOL-MPPT` includes partial-shade restart and bounded duty step; topology selection and tracking bandwidth remain OEM calibration items. |
| LV electrical and EMC qualification | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) Code A 6–16 V and load dump; [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) UN R10 07 series (accessed 2026-12-26). | `REQ-SOL-ENV-001..002` require PV converter transient and EMC qualification on the LV harness so a roof PV fault cannot disturb `PWR-LV-CRITICAL`. |

**Open calibration ledger:** (1) PV go/no-go, panel area, string topology and MPPT channel count per variant; (2) OEM HARA decision on whether catalogue QM suffices for the protection path feeding `PWR-LV-CRITICAL`; (3) 12 V battery charge acceptance and hardware overvoltage cut-off threshold; (4) reverse-blocking and chassis leakage detection thresholds; (5) dual-circuit HV trickle option thresholds and HV-qualified DC-DC ownership; (6) concrete DTC/DID/RID allocation to OEM diagnostic specification.

---

## References

- AGC Automotive — PV cells roof technical overview (VIPV roof ECU, MPPT, 12–48 V auxiliary and HV trickle): https://www.agc-automotive.com/en/products-and-solutions/pv-cells-roof (accessed 2026-12-26)
- MDPI Energies 12(20):4010 — Implementation of dual-circuit system for additional power supply based on photovoltaic converters for electric vehicles: https://www.mdpi.com/1996-1073/12/20/4010 (accessed 2026-12-26)
- Progress in Photovoltaics (2025) — Performance analysis of an onboard PV system on a demonstrator light commercial vehicle (10 x 12 V MPPTs, 1.14 kWh LV buffer): https://onlinelibrary.wiley.com/doi/full/10.1002/pip.3897 (accessed 2026-12-26)
- Solar RRL (2022) — Demonstration of feeding vehicle-integrated photovoltaic energy into the HV on-board network (LV SoC > 90 %, HV SoC < 98 %): https://onlinelibrary.wiley.com/doi/abs/10.1002/solr.202100516 (accessed 2026-12-26)
- IEEE Xplore — Analysis and system design optimization of PV panel and DC-DC converter topologies for VIPV (DAB, LLC, flyback): https://ieeexplore.ieee.org/document/11131317 (accessed 2026-12-26)
- MDPI World Electric Vehicle Journal 16(11):610 — Feasibility analysis and optimisation of VIPV systems: https://www.mdpi.com/2032-6653/16/11/610/html (accessed 2026-12-26)
- ISO 26262-3:2018 (HARA and scope), ISO 26262-4:2018 (TSR), ISO 26262-5:2018 (hardware): https://www.iso.org/standard/68385.html ; https://www.iso.org/standard/68386.html ; https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- UN Regulation No. 10, 07 series — Electromagnetic compatibility: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- ISO 16750-2:2023 — Electrical loads; ISO 16750-4 — Climatic loads: https://www.iso.org/standard/76119.html ; https://nen.nl/en/norm/pdf/preview/document/145633 (accessed 2026-12-26)
- AUTOSAR R26-11 — Classic Platform Diagnostic Communication Manager: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf (accessed 2026-12-26)

