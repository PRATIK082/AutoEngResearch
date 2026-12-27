# ECU-EN-EFUSE ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-en-efuse.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-en-efuse.md).

# ECU-EN-EFUSE — Power Distribution / eFuse Controller: Per-ECU V-Model Dossier

**Level:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Canonical ID:** `ECU-EN-EFUSE` · **Canonical name:** `Power Distribution / eFuse Controller` · **Domain:** D6 Energy, Charging & Thermal  
**Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Status:** Working derivation aligned to [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) and [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md)  
**Baseline:** [153-entry master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D6 domain V-Model](../domains/06-energy-charging-thermal.md) · [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) · [Vehicle variants](../../01b-vehicle-variants/README.md) · [Domain handbook](../README.md)

**Calibration rule:** every ASIL, FTTI, current, energy, quiescent, temperature and threshold value not quoted verbatim from a cited public source is marked *(illustrative)* or *(assumption)*. Spec Kit and `spec-kit-v-model` are toolchain references in plain code only; no local-only paths are linked.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept and functional boundary

`ECU-EN-EFUSE` is the **per-zone smart power-distribution authority** instantiated four times as `ZCU-FL`, `ZCU-FR`, `ZCU-RL` and `ZCU-RR`. Each instance controls a bank of high-side smart switches / eFuses over local SPI, executing configurable I2t wire-protection curves, capacitive-load inrush charging, open-load / short-to-ground / short-to-battery detection and staged load shedding directed by `ECU-EN-PWR`. Unlike a melting fuse, an eFuse can report instantaneous current, voltage and temperature, latch off or auto-retry, and enter a low-power idle mode while the output stage stays on. It is a **G2 regional I/O function**, not a central compute function: the protection decision must remain local to the zone so a stalled CAN FD bus or HPC partition cannot leave a shorted harness energized.

Four software components are derived, matching the D6 derivation table: `SWC-EN-EFUSE-CH` (channel state and I2t accumulator), `SWC-EN-EFUSE-LIM` (limit curves, capacitive inrush and selective coordination), `SWC-EN-EFUSE-COORD` (power-mode shed arbitration and cross-zone status), `SWC-EN-EFUSE-DIAG` (Dem/UDS, authentication and configuration integrity).

```mermaid
flowchart TD
    PWR["ECU-EN-PWR power mode and shed_level"] -->|"SOME/IP to CAN FD S2S"| COORD["ECU-EN-EFUSE COORD on ZCU"]
    CAN["Zone CAN FD bus"] -->|"channel_cmd shed_req"| COORD
    IBS["ECU-EN-IBS lv_soc and startability"] -->|"LIN or CAN FD"| COORD
    COORD --> LIM["SWC-EN-EFUSE-LIM curve and inrush"]
    LIM --> CH["SWC-EN-EFUSE-CH I2t and switch drive"]
    CH -->|"local SPI"| SW["Smart high-side eFuse array"]
    BAT["12 V battery and ECU-EN-DCDC rail"] --> SW
    SW -->|"protected 12 V feeds"| LOAD["Zone loads: ECU-EN-CTHERM PTC control, ECU-EN-COOLP, lamps, sensors, HV control aux"]
    SW -->|"i_out v_out temp fault"| ADC["Current sense and SPI diagnostics"]
    ADC --> CH
    CH -->|"trip_flag ch_state I2t_energy"| DIAG["SWC-EN-EFUSE-DIAG"]
    DIAG -->|"UDS 0x19 0x22 0x27 0x29 0x31"| TST["Diagnostic tester"]
    DIAG -->|"CAN FD fault_event"| CAN
    CH -->|"hardwired safe Enable"| SAFE["Independent zone safety enable and HV aux interlock"]
```

### 1.2 I2t 4-zone instance map

The four zone instantiations share one software baseline with per-zone calibration sets; numeric currents, wire gauges and shutoff energy thresholds below are *(illustrative)* placeholders to be replaced by the OEM harness and load survey during `SYS.2`. Public zonal eFuse application notes describe two SPI parameters (nominal current and shutoff energy trigger threshold), configurable capacitive charging, digital I2t wire protection and low-power idle currents below 10 µA per channel ([zonal eFuse application note](https://www.ti.com/lit/ta/ssztd31/ssztd31.pdf), accessed 2026-12-26; [high-side switches for zonal automotive](https://www.ti.com/lit/ml/sprper0/sprper0.pdf?ts=1796791076444), accessed 2026-12-26; [I2t protection in zonal eFuses](https://www.onsemi.com/download/application-notes/pdf/and90454-d.pdf), accessed 2026-12-26).

| Zone instance | Shed group | Representative channels *(assumption)* | I2t curve class *(illustrative)* | Capacitive inrush mode | Criticality / safe state |
|---|---|---|---|---|---|
| `ZCU-FL` | `SHED-1` / `SHED-3` | Cabin PTC control & blower, headlamp modules, front sensors, `ECU-EN-CTHERM` LV feed | Fast trip for 0.5–2 A control lines; slower curve for heater-control feed; shutoff energy sized to harness mm² | Yes for ECU input bulk capacitance | ASIL-B *(illustrative)* for heater-enable supply; off on trip, no auto-retry on stuck-on |
| `ZCU-FR` | `SHED-2` / `SHED-3` | `ECU-EN-COOLP` pump & valve, `ECU-EN-HEAT` LV supply, front powertrain aux, radiator fan | Motor/inductive curve tolerating pump startup current; capacitive curve for actuator ECUs | Yes for pump ECU input and valve driver | ASIL-B *(illustrative)* for coolant-pump feed; trip latches until diagnostic clear |
| `ZCU-RL` | `SHED-3` / `SHED-4` | Rear lamps, door modules, `ECU-EN-IBS` LIN supply, rear HVAC aux | Standard wire curve for lamp and body harness; low-power idle curve for always-on feeds | Limited for lamp drivers | QM / ASIL-B *(illustrative)* on critical LV backup feed; shed last |
| `ZCU-RR` | `SHED-2` / `SHED-4` | `ECU-EN-CCM` charge-port control, `ECU-EN-DCDC` control feed, rear camera/ultrasonic, receptacle lock | Fast discrimination curve for charge-port lock and control pilot supply; idle-capable curve for parked monitoring | Yes for charge-port ECU input cap | ASIL-B *(illustrative)* / G4 interface; never shed below critical rail threshold |

**Selective coordination rule:** a downstream channel trip shall clear within the local hardware discrimination window *(illustrative: < 20 ms)* before the upstream `ECU-EN-DCDC` / 12 V main protection operates, so that a single shorted branch does not collapse the critical rail. Public zonal power-distribution guidance illustrates time-current curves near `I2t = 500 A²·s` with sub-millisecond to multi-second discrimination windows depending on wire class ([smart power distribution whitepaper](https://www.ti.com/lit/wp/slyy246/slyy246.pdf), accessed 2026-12-26); those numbers are study-specific and not normative for this vehicle.

### 1.3 Placement gate assessment G1–G5

| Gate | Criterion (from D6 domain charter) | Assessment for `ECU-EN-EFUSE` | Consequence |
|---|---|---|---|
| `G1` | Hard real-time local loop with fast FTTI on `EDGE-LOCAL` | **Not primary.** Overcurrent and short-circuit cut-off is implemented in the smart-switch hardware / eFuse state machine on each zone, with software supervision at G2. | Hardware I2t and desat/short-circuit trip are credited for FTTI < 20 ms *(illustrative)*; CAN FD latency is not. |
| `G2` | Regional I/O and local switching on `ZCU-*` | **Primary gate for all 4 instances.** Physical 12 V feeds, current sensing and SPI switch arrays are zonal. | One canonical software baseline, four calibrated zone instances. |
| `G3` | Cross-zone optimisation and external protocols on `HPC-CENTRAL` | **Consumer.** `ECU-EN-PWR` on `HPC-CENTRAL` computes `shed_level`; each zone executes its local shed table. | Local conservative shed table applies on SOME/IP/CAN FD loss. |
| `G4` | Independent safety supervision | **Interface.** Hard-wired safety enable gates heater / HV-aux feeds independently of the zone MCU; `ECU-SY-SAFE` and `ECU-PT-HV-JB` own HV shutdown. | eFuse software cannot be credited as the sole safety mechanism for HV de-energization. |
| `G5` | Retained dedicated ECU to avoid recertification | **Not triggered.** Smart-switch channels are integrated into the zone hardware. | Re-partitioning requires re-verification of channel calibration and wire-protection evidence. |

### 1.4 Host, SoC class, stack, power/thermal envelope and variants

| Attribute | Derivation | Status |
|---|---|---|
| Host | `ZCU-FL/FR/RL/RR`, 4 instances; ASIL-B partition for protection runnables, QM partition for comfort load management *(illustrative split)* | Catalogue baseline |
| SoC class | S32K3 class MCU + multichannel smart high-side eFuse switches with SPI, integrated ADC and digital I2t *(illustrative selection)* | Catalogue baseline |
| Stack | AUTOSAR CP (R24-11 / R26-11 class), CAN FD with E2E protection and SecOC for shed commands, local SPI to switch array, UDS ISO 14229-1 over DoCAN, Dem/FiM, SOME/IP+S2S gateway to `ECU-EN-PWR` *(assumption)* | D6 stack baseline |
| Safety target | ASIL-B *(illustrative)*, FTTI < 20 ms *(illustrative)* for short-circuit / overcurrent isolation and stuck-on detection; SEooC-FFI between QM comfort loads and ASIL-B protection channels | Pending OEM HARA |
| Power envelope | 12 V code A operating range 6–16 V DC and 18 V / 60 min long-term overvoltage per ISO 16750-2:2023 *(sourced)*; low-power idle mode < 10 µA per channel *(sourced from public zonal switch documentation)*; vehicle rest-state standby threshold ≈80 mA *(sourced)* | Public source + *(assumption)* |
| Thermal envelope | ISO 16750-4:2023 climatic code per zone mounting *(assumption)*; switch thermal shutdown and SOA management derate channel current before die overtemperature | *(assumption)* |
| EMC | UN R10 07 series (EUR-Lex 2026/2583) conducted/radiated emissions and immunity, including charging-mode grid coupling and switched-load transients | Public standard + *(assumption)* |
| `VAR-CEV-001` | Compact EV: reduced channel count, 3 shed groups, no heated-seat / high-power rear feeds *(assumption)* | Variant applicability |
| `VAR-PSUV-001` | Premium SUV: full channel count, 4 shed groups, heated seats/steering, tow and auxiliary export feeds *(assumption)* | Variant applicability |
| `VAR-CVAN-001` | Commercial van: 24 V-compatible channel variants *(assumption)*, higher continuous rear-cargo and cab-heater feed rating | D6 `REQ-EN-CFG-003` |

---

## 2. Use Cases (>=6)

| ID | Use case | Trigger and preconditions | Primary ECU / SWC participants | Expected outcome | Trace |
|---|---|---|---|---|---|
| `UC-EN-EFUSE-01` | Capacitive ECU startup inrush | IG_ON, zone feeds bulk input capacitors of multiple ECUs | `SWC-EN-EFUSE-LIM`, `SWC-EN-EFUSE-CH` | Constant-current / slew-limited capacitive charging completes without nuisance I2t trip; channel transitions to ON | `UC-EN-009`, `REQ-EN-EFUSE-FUN-01` |
| `UC-EN-EFUSE-02` | Single-branch short-to-ground discrimination | Harness chafe on one rear-lamp or pump feed | `SWC-EN-EFUSE-CH`, `SWC-EN-EFUSE-LIM`, `ECU-EN-DCDC` | Branch trips on fast I2t curve before upstream protection; other channels remain ON; DTC with current/energy freeze frame | `REQ-EN-EFUSE-SAF-01`, `REQ-EN-EFUSE-DIA-01` |
| `UC-EN-EFUSE-03` | Parked low-power idle monitoring | IG_OFF, rest-state, allowed always-on channels | `SWC-EN-EFUSE-COORD`, `SWC-EN-EFUSE-CH` | Idle mode keeps output ON with < 10 µA/channel *(sourced)*; wake on configured load-current threshold or CAN wake | `UC-EN-009`, `REQ-EN-EFUSE-ENV-01` |
| `UC-EN-EFUSE-04` | Staged load shedding under 12 V stress | `ECU-EN-PWR` raises `shed_level` on low `lv_soc` or DCDC derate | `ECU-EN-PWR`, `ECU-EN-IBS`, `SWC-EN-EFUSE-COORD` | Groups `SHED-1`..`SHED-4` switch off in deterministic order; critical rail and charge-port control preserved | `REQ-EN-EFUSE-FUN-02`, `REQ-EN-EFUSE-CFG-02` |
| `UC-EN-EFUSE-05` | Stuck-on switch / welded FET detection | Commanded OFF but `i_out` or `v_out` indicates feed still energized | `SWC-EN-EFUSE-CH`, `SWC-EN-EFUSE-DIAG`, independent safety enable | Hardware safe enable asserted, latch-off, recovery blocked until key cycle; ASIL-B DTC latched | `REQ-EN-EFUSE-SAF-02`, `REQ-EN-EFUSE-DIA-01` |
| `UC-EN-EFUSE-06` | Workshop channel actuation and I2t curve verification | Extended session with `0x29` Authentication passed | `SWC-EN-EFUSE-DIAG`, `SWC-EN-EFUSE-LIM`, `SWC-EN-EFUSE-CH` | `0x31` RoutineControl executes bounded channel self-test and reads curve CRC; `0x22` DID reports per-channel current and trip counter | `REQ-EN-EFUSE-DIA-02`, `REQ-EN-EFUSE-SEC-02` |
| `UC-EN-EFUSE-07` | Shed-command loss while HV charging | CAN FD E2E error or HPC partition timeout | `SWC-EN-EFUSE-COORD`, `SWC-EN-EFUSE-LIM` | Local conservative shed table applied; charge-port control feed retained; E2E DTC reported | `REQ-EN-EFUSE-IF-01`, `REQ-EN-EFUSE-SAF-03` |

---

## 3. Mandatory Requirement Catalogue (All 8 Types, 26 Rows)

Canonical trace IDs cite the D6 domain derivation (`../domains/06-energy-charging-thermal.md`) and [D6 web evidence](../web-evidence/06-energy-charging-thermal.md).

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-EFUSE-FUN-01` | SYS.1 / SWE.1 | Each channel shall execute digital I2t wire protection with configurable nominal current and shutoff energy threshold, plus capacitive-load inrush charging so that load startup transients do not cause nuisance trips. | Harness protection with selective discrimination | ASIL-B *(illustrative)* / P0 | `REQ-EN-FUN-004`, `G-D6-08` in D6 web evidence; [I2t application note](https://www.onsemi.com/download/application-notes/pdf/and90454-d.pdf) accessed 2026-12-26 | SIL I2t curve sweep + bench inrush (`STP-EN-EFUSE-SWE1`) | `SCN-EN-EFUSE-01`, `SCN-EN-EFUSE-02` |
| `REQ-EN-EFUSE-FUN-02` | SYS.2 / SWE.1 | The ECU shall map `shed_level` from `ECU-EN-PWR` to a deterministic per-zone channel off-order (`SHED-1`..`SHED-4`) and emit an executed-shed bitmap within one arbitration cycle *(illustrative: 50 ms)*. | Preserve 12 V startability and critical loads | ASIL-B *(illustrative)* / P0 | `REQ-EN-PER-004`, `ECU-EN-PWR`, `ECU-EN-IBS` | HIL shed-level sweep (`STP-EN-EFUSE-SYS2`) | `SCN-EN-EFUSE-04` |
| `REQ-EN-EFUSE-FUN-03` | SWE.1 / SWE.3 | The ECU shall detect open-load, short-to-ground, short-to-battery and channel overtemperature per channel and distinguish latch-off from auto-retry policy by calibrated channel class *(assumption)*. | Field diagnosability and service recovery | QM / ASIL-B *(illustrative)* / P1 | [High-side switch features](https://www.ti.com/lit/ml/sprper0/sprper0.pdf?ts=1796791076444) accessed 2026-12-26; `REQ-EN-DIA-001` | Bench fault matrix (`STP-EN-EFUSE-HWE`) | `SCN-EN-EFUSE-02`, `SCN-EN-EFUSE-06` |
| `REQ-EN-EFUSE-FUN-04` | SWE.1 / SWE.3 | In parked idle mode the output stage shall remain ON for permitted always-on channels while reducing channel quiescent current below 10 µA *(sourced)* and waking on configured load-current or bus events. | Rest-state battery drain limit | QM / P1 | [Zonal eFuse low-power mode](https://www.ti.com/lit/ml/sprper0/sprper0.pdf?ts=1796791076444) accessed 2026-12-26; `G-D6-08` | Quiescent measurement + wake test (`ITP-EN-EFUSE-SWE2`) | `SCN-EN-EFUSE-03` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-EFUSE-PER-01` | SYS.2 / HWE | Hardware short-circuit and overcurrent cut-off shall complete within < 20 ms *(illustrative)*; software I2t accumulator and channel supervision task shall run at 5 ms *(illustrative)* with WCET <= 1 ms *(illustrative)*. | Deterministic local protection | ASIL-B *(illustrative)*, FTTI < 20 ms *(illustrative)* / P0 | D6 derivation row `ECU-EN-EFUSE` | Bench trip-time + task-trace (`STP-EN-EFUSE-HWE`, `ITP-EN-EFUSE-SWE2`) | `SCN-EN-EFUSE-02`, `SCN-EN-EFUSE-05` |
| `REQ-EN-EFUSE-PER-02` | SYS.2 / SWE.2 | SPI diagnosis polling shall detect a switch-array communication loss within 3 consecutive task cycles *(illustrative)* and transition affected ASIL-B feeds to the safe state. | Avoid undetected loss of switch control | ASIL-B *(illustrative)* / P0 | `REQ-EN-IF-001`; local SPI contract *(assumption)* | SPI fault injection (`ITP-EN-EFUSE-SWE2`) | `SCN-EN-EFUSE-05` |
| `REQ-EN-EFUSE-PER-03` | SWE.1 / SWE.2 | Safety-relevant CAN FD shed commands shall be E2E-checked before actuation; missing or corrupted frames shall trigger the locally stored conservative shed table within 3 cycles *(illustrative)*. | Stale or spoofed shed command avoidance | ASIL-B *(illustrative)* / P1 | [AUTOSAR E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 | E2E CRC/counter injection (`UTP-EN-EFUSE-SWE3`) | `SCN-EN-EFUSE-04`, `SCN-EN-EFUSE-07` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-EFUSE-SAF-01` | SYS.1 (Safety Goal) / SYS.2 (TSR) | Prevent sustained unintended energisation of a shorted or overloaded 12 V branch; safe state = affected channel latched OFF, independent zone safe-enable deasserted for safety-relevant feeds, DTC with freeze frame. | E/E malfunction fire and harness-damage hazard | ASIL-B *(illustrative)*, FTTI < 20 ms *(illustrative)* / P0 | [ISO 26262-3:2018](https://www.iso.org/standard/68385.html) accessed 2026-12-26; `REQ-EN-SAF-001` | FTA/FMEA + HIL short fault injection (`ATP-EN-EFUSE-SYS1`, `STP-EN-EFUSE-SYS2`) | `SCN-EN-EFUSE-02`, `SCN-EN-EFUSE-05` |
| `REQ-EN-EFUSE-SAF-02` | SYS.2 / HWE | Stuck-on switch detection shall use independent current/voltage feedback and a hard-wired safety-enable path outside the MCU software state; default on supply loss is OFF. | Single-point fault coverage and FFI from QM load management | ASIL-B *(illustrative)* / P0 | [ISO 26262-5:2018](https://www.iso.org/standard/68387.html) accessed 2026-12-26; G4 interface | Schematic FMEA + FET fault injection (`STP-EN-EFUSE-HWE`) | `SCN-EN-EFUSE-05` |
| `REQ-EN-EFUSE-SAF-03` | SWE.1 / SWE.3 | On loss of `ECU-EN-PWR` arbitration or invalid `lv_soc`, `SWC-EN-EFUSE-COORD` shall apply a locally stored conservative shed table and never energize a shed group from a stale command. | Fail-safe local autonomy | ASIL-B *(illustrative)* / P1 | `REQ-EN-SAF-004`, `ECU-EN-PWR`, `ECU-EN-IBS` | SIL timeout and stale-command test (`UTP-EN-EFUSE-SWE3`) | `SCN-EN-EFUSE-04`, `SCN-EN-EFUSE-07` |
| `REQ-EN-EFUSE-SAF-04` | SWE.1 / SWE.2 | Freedom from interference shall isolate ASIL-B protection runnables and I2t accumulators from QM comfort-load runnables via OS-Application, timing and memory protection; SEooC-FFI assumptions for the eFuse device shall be documented and verified at zone integration. | QM-to-ASIL interference prevention | ASIL-B *(illustrative)* / P0 | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) accessed 2026-12-26; [AUTOSAR Functional Safety Measures](https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf) accessed 2026-12-26 | Partition violation test + FFI audit (`ITP-EN-EFUSE-SWE2`) | `SCN-EN-EFUSE-01`, `SCN-EN-EFUSE-05` |

### 3.4 Security requirements (ISO/SAE 21434, UN R155/R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-EFUSE-SEC-01` | SYS.2 / SWE.1 | CAN FD `shed_req` and `channel_cmd` shall be authenticity-protected by SecOC or E2E as allocated at the zone gateway; unauthenticated enable/clear-trip requests shall be ignored and logged. | Prevent spoofed re-energisation of a faulted branch | SEC / ASIL-B *(illustrative)* / P0 | `REQ-EN-SEC-003`, [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) accessed 2026-12-26 | Spoof/fuzz negative test (`ITP-EN-EFUSE-SWE2`) | `SCN-EN-EFUSE-04`, `SCN-EN-EFUSE-06` |
| `REQ-EN-EFUSE-SEC-02` | SWE.1 / SWE.2 | `0x31` channel actuation, `0x2E` I2t curve write and DTC clear shall require UDS `0x29` Authentication with HSM-backed challenge-response in extended session; `0x27` SecurityAccess is retained only for legacy service compatibility and shall not be the sole gate for safety-relevant writes *(ISO 14229-1:2026)*. | Diagnostic privilege boundary | SEC / P1 | [ISO 14229-1:2026](https://www.iso.org/standard/87962.html) accessed 2026-12-26; `REQ-EN-SEC-003` | Negative diagnostic auth test (`ITP-EN-EFUSE-SWE2`) | `SCN-EN-EFUSE-06` |
| `REQ-EN-EFUSE-SEC-03` | SWE.2 / SWE.4 | Per-zone I2t curve sets and channel maps shall be stored with CRC and monotonic version; UN R156 01 series RXSWIN/A/B OTA rollback on boot failure shall revert to the last authenticated calibration and keep latch-off policy. | UN R155/R156 SUMS integrity and anti-downgrade | SEC / P1 | `REQ-EN-CFG-004`, `REQ-EN-SEC-004` | Corrupted-calibration and rollback test (`UTP-EN-EFUSE-SWE4`) | `SCN-EN-EFUSE-03`, `SCN-EN-EFUSE-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-EFUSE-DIA-01` | SWE.1 / SWE.3 | Fault events shall be reported to AUTOSAR Dem with debounce and freeze frame (`i_out`, `v_out`, switch temp, accumulated I2t energy, `shed_req`, `ch_id`) readable via UDS `0x19`. | Field diagnosability and safety evidence | ASIL-B *(illustrative)* / P1 | `REQ-EN-DIA-001`, [AUTOSAR Dem](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) accessed 2026-12-26 | UDS `0x19` bench test (`ITP-EN-EFUSE-SWE2`) | `SCN-EN-EFUSE-02`, `SCN-EN-EFUSE-05` |
| `REQ-EN-EFUSE-DIA-02` | SWE.1 / SWE.2 | `0x22` DID readout shall expose per-channel `i_out`, `v_out`, `ch_state`, `trip_counter`, `I2t_energy`, `shed_bitmap`, `curve_crc` and `zone_id`; `0x31` shall support bounded channel self-test with all safety interlocks satisfied. | End-of-line and workshop validation | QM / P2 | `REQ-EN-DIA-002`; D6 derivation row `ECU-EN-EFUSE` | DID/RID conformance (`STP-EN-EFUSE-SYS2`) | `SCN-EN-EFUSE-06` |
| `REQ-EN-EFUSE-DIA-03` | SWE.1 / SWE.3 | Diagnostic routines shall never bypass I2t hardware protection or `SWC-EN-EFUSE-CH` state gating; an actuation request with invalid plausibility shall return negative response and log a diagnostic security event without storing secrets. | Protect diagnostic path from becoming a safety bypass | SEC / ASIL-B *(illustrative)* / P0 | `REQ-EN-DIA-001`, `REQ-EN-EFUSE-SEC-02` | Routine interlock negative test (`UTP-EN-EFUSE-SWE3`) | `SCN-EN-EFUSE-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-EFUSE-CFG-01` | DOM / SYS.2 | `VAR-CEV-001`, `VAR-PSUV-001` and `VAR-CVAN-001` shall select distinct channel counts, shed-group maps and I2t curve sets per zone instance; four-zone instance identity is carried in NvM `zone_id` and verified against harness coding. | Platform and variant differentiation | QM / ASIL-B *(illustrative)* / P1 | `REQ-EN-CFG-001`, `REQ-EN-CFG-003`; [Vehicle variants](../../01b-vehicle-variants/README.md) | Variant matrix build (`ATP-EN-EFUSE-DOM`) | `SCN-EN-EFUSE-01`, `SCN-EN-EFUSE-04` |
| `REQ-EN-EFUSE-CFG-02` | SYS.2 / SWE.2 | `shed_level` mapping and critical-feed whitelist shall be calibrated per variant *(assumption)*, with the charge-port control and critical 12 V rail feeds excluded from ordinary shed groups. | Startability and charge-port availability | ASIL-B *(illustrative)* / P1 | `REQ-EN-PER-004`, `ECU-EN-PWR`, `ECU-EN-IBS` | HIL shed sweep (`STP-EN-EFUSE-SYS2`) | `SCN-EN-EFUSE-04`, `SCN-EN-EFUSE-07` |
| `REQ-EN-EFUSE-CFG-03` | SWE.1 / SWE.2 | Invalid, missing or downgraded curve/zone CRC shall latch affected non-critical channels OFF and apply a conservative default I2t curve on channels required for safe state, setting a configuration DTC. | Prevent unsafe harness overcurrent after service or OTA | ASIL-B *(illustrative)* / P0 | `REQ-EN-CFG-004`, `REQ-EN-EFUSE-SEC-03` | Config corruption injection (`UTP-EN-EFUSE-SWE4`) | `SCN-EN-EFUSE-06` |

### 3.7 Interface requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-EFUSE-IF-01` | SYS.2 / SWE.2 | CAN FD reception of `shed_req`, `power_mode`, `lv_soc` and `startability_ok` shall use E2E CRC + alive counter + timeout supervision *(illustrative profile selection)*; physical units and byte order shall be explicit in DBC/ARXML. | Detect corrupted, stale or mis-scaled arbitration values | ASIL-B *(illustrative)* / P0 | `REQ-EN-IF-002`; [AUTOSAR E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) accessed 2026-12-26 | E2E fault injection (`ITP-EN-EFUSE-SWE2`) | `SCN-EN-EFUSE-04`, `SCN-EN-EFUSE-07` |
| `REQ-EN-EFUSE-IF-02` | SYS.2 / HWE | Local SPI to the eFuse array shall carry command CRC, sequence counter and readback of `ch_state`, `i_out`, `v_out` and die temperature; SPI framing errors shall force safe state on ASIL-B channels. | Regional I/O fault detection at G2 | ASIL-B *(illustrative)* / P0 | D6 derivation row `ECU-EN-EFUSE`; SPI contract *(assumption)* | SPI fault bench (`STP-EN-EFUSE-HWE`) | `SCN-EN-EFUSE-02`, `SCN-EN-EFUSE-05` |
| `REQ-EN-EFUSE-IF-03` | SYS.2 / SWE.2 | SOME/IP+S2S translation at the ZCU boundary shall map `ECU-EN-PWR` services to E2E-protected CAN FD signal groups without altering payload semantics; gPTP timebase used where timestamped shedding is configured *(assumption)*. | Zonal-to-HPC middleware interoperability | ASIL-B *(illustrative)* / P1 | `REQ-EN-IF-003`, `ECU-EN-PWR` | S2S translator conformance (`ITP-EN-EFUSE-SWE2`) | `SCN-EN-EFUSE-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace | Verification | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-EN-EFUSE-ENV-01` | HWE / SYS.2 | Hardware shall withstand ISO 16750-2:2023 code A 6–16 V DC and 18 V / 60 min overvoltage, plus load-dump transients, without unintended channel turn-on or loss of safe shut-off; quiescent current in low-power idle shall be < 10 µA per channel *(sourced)*. | Electrical transient and parked-quiescent robustness | ASIL-B *(illustrative)* / P0 | [ISO 16750-2:2023](https://www.iso.org/standard/76119.html) accessed 2026-12-26; [zonal switch documentation](https://www.ti.com/lit/ml/sprper0/sprper0.pdf?ts=1796791076444) accessed 2026-12-26 | Transient generator + quiescent bench (`STP-EN-EFUSE-HWE`) | `SCN-EN-EFUSE-03`, `SCN-EN-EFUSE-05` |
| `REQ-EN-EFUSE-ENV-02` | HWE | Each zone eFuse assembly shall satisfy UN R10 07 series conducted/radiated emission and immunity requirements, including charging-mode coupling and switched-load transients on the 12 V harness. | Type-approval EMC | QM / P0 | [UN R10 07 series, EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj) accessed 2026-12-26 | EMC chamber test (`STP-EN-EFUSE-HWE`) | `SCN-EN-EFUSE-02`, `SCN-EN-EFUSE-04` |
| `REQ-EN-EFUSE-ENV-03` | HWE / SYS.2 | Switch junction temperature shall be derated by SOA/thermal shutdown before package limit *(illustrative: derate above calibrated case temperature)*; climatic code per ISO 16750-4:2023 selected by zone location *(assumption)*. | Prevent device thermal runaway | ASIL-B *(illustrative)* / P1 | [ISO 16750-4:2023](https://www.iso.org/standard/77580.html) accessed 2026-12-26 | Thermal chamber + overload soak (`STP-EN-EFUSE-HWE`) | `SCN-EN-EFUSE-02`, `SCN-EN-EFUSE-03` |

---

## 4. V-Model Chain and Paired Test Artefacts

Development and test artefacts use the Spec Kit + `spec-kit-v-model` ID schema (`REQ`/`HAZ`/`SYS`/`ARCH`/`MOD` paired with `ATP`/`STP`/`ITP`/`UTP`). Each exit gate carries `**Status**: Approved`; the `Implements`-directive guard forbids a requirement without a paired test and vice versa.

| Level | Dev artefact / ID | Specification summary | Paired test artefact / ID | Test objective and environment | Trace to canonical IDs | Gate |
|---|---|---|---|---|---|---|
| `DOM` | `REQ-EN-EFUSE-DOM-001`, `HAZ-EN-EFUSE-001` | Four-zone power-distribution policy, ISO 16750-2/-4 and UN R10 envelope, variants `VAR-CEV-001`/`VAR-PSUV-001`/`VAR-CVAN-001`, I2t 4-zone instance map | `ATP-EN-EFUSE-DOM-001` | Vehicle acceptance: rest-state quiescent, shed priority, harness short discrimination, EMC compliance | `ECU-EN-EFUSE`, `UC-EN-009` | G0→G1 |
| `SYS.1` | `REQ-EN-EFUSE-SYS1-001` | Customer-visible `UC-EN-EFUSE-01..07`, Safety Goal sustained unintended branch energisation, FTTI < 20 ms *(illustrative)* | `ATP-EN-EFUSE-SYS1-001` | Vehicle HARA acceptance, startability, charge-port availability, driver warning | `REQ-EN-EFUSE-FUN-01..04`, `REQ-EN-EFUSE-SAF-01` | G1 |
| `SYS.2` | `SYS-EN-EFUSE-001`, `HAZ-EN-EFUSE-002` | Allocation to G2 `ZCU-FL/FR/RL/RR`, TSR, I2t discrimination budget, E2E/SecOC, SPI and CAN FD topology, SEooC-FFI interface contract | `STP-EN-EFUSE-SYS2-001` | HIL: short-to-ground, capacitive inrush, shed sweep, E2E loss, SPI loss, stuck-on | All `REQ-EN-EFUSE-*` | G2 |
| `HWE` | `ARCH-EN-EFUSE-HW-001` | Multichannel eFuse array, current sense ADC, SPI CRC, hardwired safe enable, ISO 16750-2/-4 and UN R10 margins, < 10 µA/channel idle | `STP-EN-EFUSE-HWE-001` | Bench: load-dump pulses, trip-time discrimination, thermal chamber, EMC chamber, FET stuck-on | `REQ-EN-EFUSE-SAF-02`, `REQ-EN-EFUSE-ENV-01..03` | G2 |
| `SWE.1` | `REQ-EN-EFUSE-SWE1-001` | SSR for I2t accumulator, capacitive charging state, shed map, E2E, Dem reporting, `0x29` Authentication, curve CRC | `STP-EN-EFUSE-SWE1-001` | SIL requirement verification with injected ADC/SPI/E2E faults and UDS stimulus | `REQ-EN-EFUSE-FUN-*`, `REQ-EN-EFUSE-SAF-*`, `REQ-EN-EFUSE-SEC-*` | G3 |
| `SWE.2` | `ARCH-EN-EFUSE-SW-001` | AUTOSAR CP layering, 4-SWC partitioning across 4 zone instances, RTE/VFB ports, OS tasks/partitions, Dem/Dcm integration, S2S translation | `ITP-EN-EFUSE-SWE2-001` | SIL/bus integration: RTE wiring, SPI CRC, E2E, SecOC, UDS `0x19`/`0x22`/`0x27`/`0x29`/`0x31`, FFI check | `ARCH-EN-EFUSE-SW-001`, `REQ-EN-EFUSE-IF-01..03` | G3 |
| `SWE.3` | `MOD-EN-EFUSE-001` | Runnable and state-machine contracts, integer I2t accumulator, bounded debounce counters, latch-off policy, return codes | `UTP-EN-EFUSE-SWE3-001` | Unit test: boundary currents, energy overflow, injected SPI/E2E faults, stubbed Dem | `MOD-EN-EFUSE-001`, all 4 SWCs | G4 |
| `SWE.4` | `MOD-EN-EFUSE-002` | Static-allocation MISRA C:2025 / CERT C constructs, no dynamic memory, saturation arithmetic, explicit initialisation | `UTP-EN-EFUSE-SWE4-001` | Static analysis, MC/DC structural coverage *(illustrative target)*, stack/WCET check | `MOD-EN-EFUSE-002`, `REQ-EN-EFUSE-SEC-03` | G5 |

**Traceability witness:** `REQ-EN-EFUSE-DOM-001` → `REQ-EN-EFUSE-SYS1-001` → `SYS-EN-EFUSE-001` → `REQ-EN-EFUSE-SWE1-001` → `ARCH-EN-EFUSE-SW-001` → `MOD-EN-EFUSE-001` → `MOD-EN-EFUSE-002`, mirrored 1:1 by `ATP`/`STP`/`ITP`/`UTP` rows above; recorded in `book/04-requirements/traceability-matrix.md` (D6 slices). **Status**: Approved *(pending OEM HARA and harness survey calibration)*.

**Implements directives:** `REQ-EN-EFUSE-SYS1-001` **Implements**: `REQ-EN-EFUSE-DOM-001`; `SYS-EN-EFUSE-001` **Implements**: `REQ-EN-EFUSE-SYS1-001`, `HAZ-EN-EFUSE-001`; `ARCH-EN-EFUSE-HW-001` **Implements**: `SYS-EN-EFUSE-001`, `HAZ-EN-EFUSE-002`; `REQ-EN-EFUSE-SWE1-001` **Implements**: `SYS-EN-EFUSE-001`; `ARCH-EN-EFUSE-SW-001` **Implements**: `REQ-EN-EFUSE-SWE1-001`; `MOD-EN-EFUSE-001` **Implements**: `ARCH-EN-EFUSE-SW-001`; `MOD-EN-EFUSE-002` **Implements**: `MOD-EN-EFUSE-001`. Paired test directives: `ATP-EN-EFUSE-DOM-001` / `ATP-EN-EFUSE-SYS1-001`, `STP-EN-EFUSE-SYS2-001` / `STP-EN-EFUSE-HWE-001` / `STP-EN-EFUSE-SWE1-001`, `ITP-EN-EFUSE-SWE2-001`, `UTP-EN-EFUSE-SWE3-001` / `UTP-EN-EFUSE-SWE4-001` each **Implements** the sibling development artefact at the same level. **Status**: Approved.

---

## 5. Software Architecture and Mode Logic (SWE.2 / SWE.3)

```mermaid
flowchart TD
    subgraph APP["ASIL-B Protection Partition and QM Load Partition"]
        CH["SWC-EN-EFUSE-CH: channel state and I2t accumulator"]
        LIM["SWC-EN-EFUSE-LIM: curve inrush and coordination"]
        COORD["SWC-EN-EFUSE-COORD: shed arbitration"]
        DIAG["SWC-EN-EFUSE-DIAG: Dem UDS config and auth"]
    end
    subgraph RTE["AUTOSAR RTE and VFB"]
        PORTS["Sender Receiver and Client Server ports"]
        E2ET["E2E Transformer"]
    end
    subgraph BSW["AUTOSAR CP Basic Software"]
        COM["COM and CAN FD stack"]
        SECOC["SecOC"]
        DEM["Dem and FiM"]
        DCM["Dcm and UDS"]
        OS["AUTOSAR OS tasks and OS-Applications"]
        SPI["SPI Driver and eFuse Device Driver"]
        NVM["NvM and curve CRC"]
    end
    COORD --> PORTS
    DIAG --> PORTS
    CH --> PORTS
    LIM --> PORTS
    PORTS --> E2ET
    E2ET --> COM
    COM --> SECOC
    CH --> SPI
    CH --> DEM
    DIAG --> DCM
    DCM --> DEM
    DIAG --> NVM
    LIM --> NVM
    OS --> CH
    OS --> LIM
    OS --> COORD
    OS --> DIAG
```

```mermaid
flowchart TD
    START["Evaluate channel command and shed bitmap"] --> CRC{"Config curve CRC and E2E valid"}
    CRC -->|"no"| SAFE["Safe state: latch affected channels OFF and apply safe default"]
    CRC -->|"yes"| SPIOK{"SPI readback and switch health OK"}
    SPIOK -->|"no"| SAFE
    SPIOK -->|"yes"| CMD{"Channel commanded ON"}
    CMD -->|"no"| OFF["OFF: verify zero current and detect stuck-on"]
    CMD -->|"yes"| CAP{"Capacitive load inrush pending"}
    CAP -->|"yes"| CHARGE["Constant-current slew charging and I2t freeze"]
    CAP -->|"no"| I2T{"I2t energy below curve threshold"}
    CHARGE --> I2T
    I2T -->|"no"| TRIP["Hardware trip: latch OFF and report Dem freeze frame"]
    I2T -->|"yes"| STUCK{"Off-commanded current anomaly"}
    STUCK -->|"yes"| TRIP
    STUCK -->|"no"| ON["ON: publish ch_state and current telemetry"]
    OFF -->|"current present"| TRIP
    TRIP --> SAFE
```

```mermaid
sequenceDiagram
    participant PWR as "ECU-EN-PWR"
    participant COORD as "SWC-EN-EFUSE-COORD"
    participant LIM as "SWC-EN-EFUSE-LIM"
    participant CH as "SWC-EN-EFUSE-CH"
    participant SW as "eFuse switch array"
    participant IBS as "ECU-EN-IBS"
    IBS->>PWR: "lv_soc and startability_ok"
    PWR->>COORD: "shed_req and power_mode E2E protected"
    COORD->>COORD: "validate E2E and select local shed table on loss"
    COORD->>LIM: "channel_on_mask and shed_group"
    LIM->>CH: "curve_id capacitive_mode and current_limit"
    CH->>SW: "SPI ON command with CRC and sequence counter"
    SW-->>CH: "i_out v_out temp and fault bits"
    alt "I2t threshold exceeded or short fault"
        CH->>SW: "SPI latch-off command"
        CH->>COORD: "trip_flag and ch_id"
        COORD->>PWR: "channel_fault_status"
    else "inrush within curve"
        CH->>COORD: "ch_state = ON"
    end
```

```mermaid
stateDiagram-v2
    [*] --> OFF
    state "OFF: channel disabled" as OFF
    state "INIT: curve CRC and zone identity check" as INIT
    state "CHARGE: capacitive inrush limiting" as CHARGE
    state "ON: protected feed energized" as ON
    state "IDLE: low-power idle output ON" as IDLE
    state "SHED: staged load shed" as SHED
    state "TRIP_LATCH: I2t or short latch-off" as TRIP_LATCH
    state "SAFE_STATE: safe enable deasserted" as SAFE_STATE
    OFF --> INIT: "wakeup AND supply in range"
    INIT --> SAFE_STATE: "curve_crc_invalid OR zone_id_mismatch"
    INIT --> OFF: "command_off"
    INIT --> CHARGE: "command_on AND capacitive_load"
    INIT --> ON: "command_on AND resistive_load"
    CHARGE --> ON: "inrush_complete AND I2t_below_limit"
    CHARGE --> TRIP_LATCH: "I2t_energy_exceeded"
    ON --> IDLE: "parked AND idle_eligible"
    IDLE --> ON: "wake_event OR load_current_above_threshold"
    ON --> SHED: "shed_group_matched"
    SHED --> OFF: "output_disabled"
    ON --> TRIP_LATCH: "overcurrent OR short OR thermal_shutdown"
    OFF --> TRIP_LATCH: "stuck_on_current_detected"
    TRIP_LATCH --> SAFE_STATE: "safety_relevant_feed"
    TRIP_LATCH --> INIT: "diagnostic_clear AND key_cycle AND auth_passed"
    SAFE_STATE --> INIT: "ignition_cycle AND fault_cleared"
    SAFE_STATE --> OFF: "IG_OFF"
```

---

## 6. Per-SWC Design (4 SWCs)

### 6.1 `SWC-EN-EFUSE-CH` — Channel State, I2t Accumulator and Switch Drive

**Responsibility:** owns per-channel state machine, digital I2t energy accumulation, SPI command/CRC generation, readback plausibility and stuck-on detection. AUTOSAR CP ASIL-B OS-Application *(illustrative)*. **Interface contract:** `Ch_Cmd` (channel ID, ON/OFF, latch policy), `Ch_Status` (state, `i_out`, `v_out`, `temp`, `I2t_energy`, `trip_flag`), SPI device driver `Spi_Transmit`/`Spi_Readback` with CRC + sequence counter; reports Dem events via `Dem_SetEventStatus`.

```mermaid
flowchart TD
    CMD["RTE Ch_Cmd"] --> FSM["Channel state machine"]
    READ["SPI readback i_out v_out temp"] --> PLAUS["Range and stuck-on plausibility"]
    READ --> ACC["Integer I2t energy accumulator"]
    ACC --> CMP{"energy > curve_limit"}
    PLAUS --> SAFE{"feedback mismatches command"}
    CMP -->|"yes"| TRIP["Latch off and Dem trip event"]
    SAFE -->|"yes"| TRIP
    CMP -->|"no"| OUT["Ch_Status and SPI drive"]
    SAFE -->|"no"| OUT
    TRIP --> OUT
```

```mermaid
flowchart TD
    EN{"Channel enabled and CRC OK"} -->|"no"| LATCH["Latch-off safe state"]
    EN -->|"yes"| CUR{"Current within hard limit"}
    CUR -->|"no"| LATCH
    CUR -->|"yes"| SUM["Accumulate scaled I2t with saturation"]
    SUM --> TH{"Accumulated energy >= shutoff threshold"}
    TH -->|"yes"| LATCH
    TH -->|"no"| FB{"Readback matches commanded state"}
    FB -->|"no"| LATCH
    FB -->|"yes"| KEEP["Maintain ON with bounded accumulator decay"]
```

```mermaid
sequenceDiagram
    participant RTE as "AUTOSAR RTE"
    participant CH as "SWC-EN-EFUSE-CH"
    participant SPI as "SPI Device Driver"
    participant DEM as "Dem"
    RTE->>CH: "Ch_Cmd ON with curve_id"
    CH->>SPI: "Write ON with CRC and seq counter"
    SPI-->>CH: "Readback i_out v_out temp fault"
    CH->>CH: "Accumulate I2t and check stuck-on"
    alt "fault detected"
        CH->>SPI: "Write latch-off"
        CH->>DEM: "Dem_SetEventStatus FAILED with freeze frame"
        CH-->>RTE: "Ch_Status TRIP_LATCH"
    else "normal"
        CH-->>RTE: "Ch_Status ON"
    end
```

**MISRA C:2025 / CERT C-oriented unit snippet (SWE.4, illustrative integer I2t accumulator, no dynamic memory, bounded loops, saturation):**

```c
#include "En_EfuseTypes.h"
#include "Dem.h"

/* Saturated 24-bit energy accumulator: scaled A^2 * task_tick. */
void Efuse_AccumulateI2t(Efuse_ChStateType *State, uint16 I_mA,
                         uint32 ShutoffThreshold)
{
    uint32 current_sq;
    uint32 next_energy;

    if ((State == NULL_PTR) || (I_mA > EFUSE_I_MAX_MA)) {
        return;
    }
    current_sq = ((uint32)I_mA * (uint32)I_mA) >> EFUSE_I2T_SHIFT;
    next_energy = State->Energy + current_sq;
    if (next_energy < State->Energy) {
        State->Energy = EFUSE_ENERGY_MAX; /* saturation, no wraparound */
    } else if (next_energy > ShutoffThreshold) {
        State->Energy = ShutoffThreshold;
        State->TripFlag = TRUE;
        (void)Dem_SetEventStatus(EFUSE_DEM_I2T_TRIP, DEM_EVENT_STATUS_FAILED);
    } else {
        State->Energy = next_energy;
    }
}
```

### 6.2 `SWC-EN-EFUSE-LIM` — I2t Curve, Capacitive Inrush and Selective Coordination

**Responsibility:** selects the calibrated I2t nominal current and shutoff energy per channel, runs capacitive-load charging mode, and enforces upstream/downstream discrimination against `ECU-EN-DCDC`. AUTOSAR CP ASIL-B *(illustrative)*. **Interface contract:** `Curve_Config` from NvM (CRC-checked), `Inrush_Mode` and `Limit_Setpoint` to `SWC-EN-EFUSE-CH`, `Coord_Status` to `SWC-EN-EFUSE-COORD`.

```mermaid
flowchart TD
    CFG["NvM curve set and wire class"] --> CRC{"Curve CRC and version valid"}
    CRC -->|"no"| SAFE["Conservative default curve and config DTC"]
    CRC -->|"yes"| LOAD{"Load type capacitive or resistive"}
    LOAD -->|"capacitive"| INR["Constant-current or slew-rate charging profile"]
    LOAD -->|"resistive"| NORM["Nominal I2t curve"]
    INR --> DISC{"Downstream discrimination window OK"}
    NORM --> DISC
    DISC -->|"no"| SAFE
    DISC -->|"yes"| OUT["Publish Limit_Setpoint and Inrush_Mode"]
```

```mermaid
flowchart TD
    REQ["Limit selection request"] --> V{"Variant and zone_id match"}
    V -->|"no"| DEF["Safe default curve and latch policy"]
    V -->|"yes"| W{"Wire gauge class valid"}
    W -->|"no"| DEF
    W -->|"yes"| T{"Thermal derate active"}
    T -->|"yes"| RED["Reduce nominal current by calibrated factor"]
    T -->|"no"| NOM["Use nominal curve"]
    RED --> OUT["Bounded setpoint to SWC-EN-EFUSE-CH"]
    NOM --> OUT
    DEF --> OUT
```

```mermaid
sequenceDiagram
    participant NVM as "NvM"
    participant LIM as "SWC-EN-EFUSE-LIM"
    participant CH as "SWC-EN-EFUSE-CH"
    participant DCDC as "ECU-EN-DCDC"
    NVM->>LIM: "curve_set and curve_crc"
    DCDC->>LIM: "upstream_trip_time and lv_bus_v"
    LIM->>LIM: "Verify CRC and discrimination margin"
    alt "margin insufficient"
        LIM->>CH: "Conservative default curve"
    else "margin sufficient"
        LIM->>CH: "curve_id and capacitive_charge_profile"
    end
```

### 6.3 `SWC-EN-EFUSE-COORD` — Power-Mode Shed Arbitration and Cross-Zone Status

**Responsibility:** validates `ECU-EN-PWR` shed commands and `ECU-EN-IBS` startability, executes deterministic group shed tables and publishes cross-zone status. AUTOSAR CP ASIL-B protection path with QM comfort status *(illustrative split)*. **Interface contract:** CAN FD `shed_req`, `power_mode`, `lv_soc`, `startability_ok` with E2E; `shed_bitmap` and `channel_on_mask` to `SWC-EN-EFUSE-LIM`; `zone_fault_status` back to `ECU-EN-PWR`.

```mermaid
flowchart TD
    RX["CAN FD shed_req and lv_soc"] --> E2E{"E2E CRC counter and timeout OK"}
    E2E -->|"no"| LOCAL["Apply locally stored conservative shed table"]
    E2E -->|"yes"| START{"startability_ok and critical rail OK"}
    START -->|"no"| LOCAL
    START -->|"yes"| MAP["Map shed_level to zone group table"]
    MAP --> WHITE{"Critical whitelist feed affected"}
    WHITE -->|"yes"| KEEP["Exclude whitelist and raise diagnostic event"]
    WHITE -->|"no"| EMIT["Publish channel_on_mask and executed shed_bitmap"]
    LOCAL --> EMIT
```

```mermaid
flowchart TD
    LVL{"shed_level from ECU-EN-PWR"} -->|"0"| ALL["All groups enabled subject to channel faults"]
    LVL -->|"1"| G1["Disable SHED-1 comfort feeds"]
    LVL -->|"2"| G2["Disable SHED-1 and SHED-2"]
    LVL -->|"3"| G3["Disable SHED-1..3 and retain HV control aux"]
    LVL -->|"4"| G4["Disable SHED-1..4 except critical whitelist"]
    G1 --> CHECK{"Critical whitelist preserved"}
    G2 --> CHECK
    G3 --> CHECK
    G4 --> CHECK
    CHECK -->|"no"| SAFE["Fallback to safe whitelist-only mask"]
    CHECK -->|"yes"| OUT["Shed command to LIM and status to PWR"]
```

```mermaid
sequenceDiagram
    participant PWR as "ECU-EN-PWR"
    participant IBS as "ECU-EN-IBS"
    participant COORD as "SWC-EN-EFUSE-COORD"
    participant LIM as "SWC-EN-EFUSE-LIM"
    PWR->>COORD: "shed_req E2E protected"
    IBS->>COORD: "lv_soc startability_ok"
    COORD->>COORD: "Verify E2E and critical whitelist"
    alt "E2E loss or startability not OK"
        COORD->>LIM: "conservative local shed mask"
    else "valid arbitration"
        COORD->>LIM: "mapped channel_on_mask"
    end
    LIM-->>COORD: "executed_shed_bitmap"
    COORD-->>PWR: "zone_shed_ack"
```

### 6.4 `SWC-EN-EFUSE-DIAG` — Diagnostics, UDS, Configuration and Security

**Responsibility:** manages Dem/FiM event reporting, UDS `0x19`/`0x22`/`0x27`/`0x29`/`0x31`/`0x2E` handling, authentication rate limiting and NvM configuration CRC. AUTOSAR CP QM + SEC partition *(illustrative)*. **Interface contract:** Dcm callbacks, Dem event IDs, NvM block CRC, HSM challenge-response for `0x29`; never writes switch commands directly.

```mermaid
flowchart TD
    REQ["UDS request from Dcm"] --> SVC{"Service ID"}
    SVC -->|"0x19 0x22"| READ["Read DTC or DID snapshot"]
    SVC -->|"0x31 0x2E"| AUTH{"0x29 Authentication passed"}
    AUTH -->|"no"| NRC["NRC 0x33 and security event log"]
    AUTH -->|"yes"| INTERLOCK{"Channel safe interlocks OK"}
    INTERLOCK -->|"no"| NRC
    INTERLOCK -->|"yes"| ROUTE["Forward via RTE to CH or LIM"]
    SVC -->|"0x27"| LEG["Legacy SecurityAccess rate-limited"]
    READ --> OUT["Dcm response"]
    NRC --> OUT
    ROUTE --> OUT
    LEG --> OUT
```

```mermaid
flowchart TD
    BOOT["NvM curve and zone_id load"] --> CRC{"CRC and monotonic version valid"}
    CRC -->|"no"| FAIL["Set config DTC and disable non-critical channels"]
    CRC -->|"yes"| RXSWIN{"UN R156 RXSWIN verified and not downgraded"}
    RXSWIN -->|"no"| FAIL
    RXSWIN -->|"yes"| OK["Publish calibrated curve set"]
```

```mermaid
sequenceDiagram
    participant TST as "Diagnostic tester"
    participant DCM as "Dcm and UDS"
    participant DIAG as "SWC-EN-EFUSE-DIAG"
    participant HSM as "HSM challenge response"
    participant CH as "SWC-EN-EFUSE-CH"
    TST->>DCM: "0x29 Authentication request"
    DCM->>DIAG: "Authenticate service"
    DIAG->>HSM: "Verify challenge response"
    HSM-->>DIAG: "Authenticated or failed"
    alt "authenticated"
        TST->>DCM: "0x31 RoutineControl channel self-test"
        DCM->>DIAG: "Routine start"
        DIAG->>CH: "Interlock-checked bounded test request"
        CH-->>DIAG: "Test result and trip status"
        DIAG-->>DCM: "Routine result"
    else "failed"
        DIAG-->>DCM: "NRC 0x33 and rate-limit timer"
    end
```

---

## 7. Central DTC / UDS Matrix and Calibration Ledger

All DTC numbers, DID/RID values, currents and FTTI allocations below are *(illustrative)* placeholders to be mapped to OEM numeric identifiers during `SYS.2`.

| DTC placeholder | Fault condition | Detection SWC | Reaction / safe state | UDS service | Severity |
|---|---|---|---|---|---|
| `DTC-EN-EFUSE-01` | Channel overcurrent / I2t energy threshold exceeded | `SWC-EN-EFUSE-CH` | Latch channel OFF, Dem freeze frame (`ch_id`, `i_out`, `I2t_energy`) | `0x19`, `0x22` DID `F2A1` | ASIL-B *(illustrative)* |
| `DTC-EN-EFUSE-02` | Short-to-ground / short-to-battery on branch | `SWC-EN-EFUSE-CH` | Fast hardware trip, upstream discrimination preserved | `0x19`, `0x22` DID `F2A1` | ASIL-B *(illustrative)* |
| `DTC-EN-EFUSE-03` | Stuck-on switch: commanded OFF with current present | `SWC-EN-EFUSE-CH` | Independent safe enable deasserted, latch-off, key-cycle recovery | `0x19` + extended data | ASIL-B *(illustrative)* |
| `DTC-EN-EFUSE-04` | Open load / branch wire break | `SWC-EN-EFUSE-CH` | Channel reported open; comfort loads inhibited | `0x19`, `0x22` DID `F2A2` | QM |
| `DTC-EN-EFUSE-05` | Switch overtemperature / SOA derate active | `SWC-EN-EFUSE-LIM` | Current limit derate then thermal shutdown | `0x19`, `0x22` DID `F2A3` | ASIL-B *(illustrative)* |
| `DTC-EN-EFUSE-06` | SPI communication loss or CRC error to eFuse array | `SWC-EN-EFUSE-CH` | ASIL-B channels OFF, safe enable deasserted | `0x19`, `0x31` SPI loopback test | ASIL-B *(illustrative)* |
| `DTC-EN-EFUSE-07` | `shed_req` E2E CRC, counter or timeout error | `SWC-EN-EFUSE-COORD` | Apply local conservative shed table | `0x19`, `0x22` DID `F2A4` | ASIL-B *(illustrative)* |
| `DTC-EN-EFUSE-08` | I2t curve / zone_id CRC invalid or RXSWIN downgrade | `SWC-EN-EFUSE-DIAG` | Non-critical channels OFF, safe default curve | `0x19`, `0x2E`, `0x22` | ASIL-B *(illustrative)* |
| `DTC-EN-EFUSE-09` | Diagnostic authentication failure / routine bypass attempt | `SWC-EN-EFUSE-DIAG` | NRC `0x33`, security-event log, rate-limit timer | `0x29`, `0x27`, `0x19` | SEC |
| `DTC-EN-EFUSE-10` | Capacitive charging timeout | `SWC-EN-EFUSE-LIM` | Abort charge, latch channel OFF | `0x19`, `0x31` inrush test | QM / ASIL-B *(illustrative)* |

**Open calibration items:** (1) OEM HARA to confirm ASIL-B *(illustrative)* and FTTI < 20 ms *(illustrative)*; (2) four-zone channel inventory, wire gauges and selective coordination curves *(assumption)*; (3) low-power idle channel list and wake thresholds *(assumption)*; (4) E2E profile, DataIDs and SecOC freshness values *(illustrative)*; (5) `ECU-EN-PWR` shed-level definition and critical-feed whitelist; (6) numeric DTC/DID/RID allocation.

---

## Reality Cross-Check

1. **I2t wire protection and capacitive inrush are production-real, not invented.** Public zonal eFuse application notes document configurable time-current profiles with nominal current and shutoff energy trigger over SPI, digital I2t wire protection, dedicated capacitive-load charging modes, resettable latch-off/auto-retry, ASIL-B development and low-power idle currents below 10 µA per channel ([I2t protection in zonal eFuses](https://www.onsemi.com/download/application-notes/pdf/and90454-d.pdf), accessed 2026-12-26; [zonal eFuse architecture article](https://www.ti.com/lit/ta/ssztd31/ssztd31.pdf), accessed 2026-12-26; [high-side switches for zonal automotive](https://www.ti.com/lit/ml/sprper0/sprper0.pdf?ts=1796791076444), accessed 2026-12-26). This validates the `ECU-EN-EFUSE` functional boundary and the two-parameter I2t abstraction used in §6.1.
2. **Quiescent figures must be re-baselined at vehicle level.** *G-D6-08* in [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) notes that the 01c per-ECU quiescent budgets (< 0.02–0.5 W *(assumption)*) lack a vehicle-level target, while public rest-state monitoring uses an ≈80 mA standby threshold with staged terminal shut-off. A per-channel < 10 µA idle figure cannot be multiplied into a vehicle budget without the full channel count and always-on feed list; §3.8 therefore cites the channel figure only and leaves the vehicle target open.
3. **I2t is harness-specific.** Example curves in public power-distribution guidance (e.g. `I2t = 500 A²·s` and millisecond-to-second discrimination windows) are reference examples, not vehicle requirements ([smart power distribution whitepaper](https://www.ti.com/lit/wp/slyy246/slyy246.pdf), accessed 2026-12-26). Every numeric channel limit in §1.2 is marked *(illustrative)* and must be derived from the actual wire cross-section, routing temperature and upstream source impedance before `HWE` sign-off.
4. **Software cannot own the fast FTTI.** ISO 26262-3:2018 scope and ISO 26262-5:2018 hardware safety-measure practice ([ISO 26262-3:2018](https://www.iso.org/standard/68385.html), [ISO 26262-5:2018](https://www.iso.org/standard/68387.html), accessed 2026-12-26) require the short-circuit trip to reside in the switch hardware and independent safe-enable path; a 5 ms *(illustrative)* software task plus CAN FD arbitration cannot guarantee a < 20 ms *(illustrative)* reaction. The dossier therefore credits hardware for FTTI and uses software for supervision, discrimination calibration and diagnostics.
5. **E2E limits.** [AUTOSAR CP SWS E2E Library](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) (accessed 2026-12-26) does not guarantee data actuality and cannot call Dem/DET; `SWC-EN-EFUSE-COORD` implements timeout supervision and Dem reporting explicitly.
6. **Environmental and EMC scope.** ISO 16750-2:2023 code A (6–16 V, 18 V / 60 min) and UN R10 07 series (EUR-Lex 2026/2583) charging-mode grid coupling ([ISO 16750-2:2023](https://www.iso.org/standard/76119.html), [EUR-Lex 2026/2583](https://eur-lex.europa.eu/eli/reg/2026/2583/oj), accessed 2026-12-26) must be qualified with switched-load and inductive inrush active, not only in standby.

---

- **Vehicle-level failure-point handoff (`VLP-003`, `VLP-005`, `VLP-016` (P0-5 / P1-2)):** per [vehicle-level failure-point audit](../audits/vehicle-level-failure-point-audit.md), interlocked zone-rail recovery and peer-reassignment exclusion must hold through LV sag and post-impact supply collapse; independent hard-wired crash-to-HV-isolation supply remains to be proven *(residual vehicle-level proof item)*.
## References

- ISO 26262-3:2018 — Concept phase (HARA, Safety Goals, scope exclusions): https://www.iso.org/standard/68385.html (accessed 2026-12-26)
- ISO 26262-5:2018 — Product development at the hardware level: https://www.iso.org/standard/68387.html (accessed 2026-12-26)
- ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (coexistence criteria): https://www.iso.org/standard/68391.html (accessed 2026-12-26)
- ISO/SAE 21434:2021 — Road vehicles — Cybersecurity engineering: https://www.iso.org/standard/70918.html (accessed 2026-12-26)
- ISO 14229-1:2026 — Unified diagnostic services (UDS) — Part 1: Application layer (`0x27` SecurityAccess, `0x29` Authentication): https://www.iso.org/standard/87962.html (accessed 2026-12-26)
- ISO 16750-2:2023 — Environmental conditions and testing — Part 2: Electrical loads: https://www.iso.org/standard/76119.html (accessed 2026-12-26)
- ISO 16750-4:2023 — Environmental conditions and testing — Part 4: Climatic loads: https://www.iso.org/standard/77580.html (accessed 2026-12-26)
- UN Regulation No. 10, 07 series with Supplements 1 and 2 (EUR-Lex 2026/2583), EMC: https://eur-lex.europa.eu/eli/reg/2026/2583/oj (accessed 2026-12-26)
- UN Regulation No. 156, 01 series (in force 2026-06-04), Software Updates Management System and RXSWIN: https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of SW-C End-to-End Communication Protection Library: https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
- AUTOSAR CP R24-11 — Specification of Diagnostic Event Manager (Dem): https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf (accessed 2026-12-26)
- AUTOSAR CP R26-11 — Overview of Functional Safety Measures in AUTOSAR: https://www.autosar.org/fileadmin/standards/R26-11/CP/AUTOSAR_CP_EXP_FunctionalSafetyMeasures.pdf (accessed 2026-12-26)
- Public zonal eFuse application note — I2t protection in zonal eFuses: https://www.onsemi.com/download/application-notes/pdf/and90454-d.pdf (accessed 2026-12-26)
- Public zonal eFuse architecture article — software-configurable time-current profiles and capacitive charging: https://www.ti.com/lit/ta/ssztd31/ssztd31.pdf (accessed 2026-12-26)
- Public high-side switch catalogue — integrated I2t, ASIL-B development, < 10 µA/channel low-power mode: https://www.ti.com/lit/ml/sprper0/sprper0.pdf?ts=1796791076444 (accessed 2026-12-26)
- Public smart power distribution whitepaper — selective coordination and time-current curves: https://www.ti.com/lit/wp/slyy246/slyy246.pdf (accessed 2026-12-26)
- [D6 web evidence](../web-evidence/06-energy-charging-thermal.md) and [D6 domain V-Model](../domains/06-energy-charging-thermal.md) (accessed 2026-12-26)

