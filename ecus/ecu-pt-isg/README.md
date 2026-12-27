# ECU-PT-ISG ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-isg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-isg.md).

# ECU-PT-ISG — Integrated Starter Generator Controller Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-ISG` · **Canonical name:** Integrated Starter Generator Controller · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook  
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `DERIVED` — `EDGE-LOCAL` / `AURIX TC3x + SiC inverter` / `CAN FD` / `ASIL-D` / `EDGE`  
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) §6 · **Web evidence:** [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) §1.3, §2, §3, §4 `G-06`/`G-10` · **Protocol:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)  
**Decomposition rules:** [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · **Diagram rules:** [ADR-005](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) (`flowchart`, `sequenceDiagram`, `stateDiagram-v2` only; quoted ASCII labels)  
**Legacy handbook index:** [ecus/README.md](../../../ecus/README.md) · **Date / evidence access:** 2026-12-26 · **Gate status:** `**Status**: Approved` for `DOM`..`SWE.4` subject to OEM HARA and inverter safe-state confirmation *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-ISG` integrates the electric machine inverter and supervisory control for a belt-driven or crank-mounted integrated starter generator. It performs engine cranking and hybrid restart, torque assist during launch/overtake, regenerative recuperation, and DC-link voltage regulation in coordination with `ECU-PT-HCU`, `ECU-PT-SSS`, `ECU-PT-VCU`, `ECU-PT-BMS` and `ECU-PT-HV-JB`. Two **hardware variants** are distinguished per web-evidence `G-06`: a **48 V BSG variant using low-voltage MOS power stages** (no SiC, no HV contactors) and a **HV ISG variant using 400/800 V SiC power modules** with HVIL, precharge supervision and active discharge. The catalogue phrase "48 V / HV SiC inverter" is qualified so that SiC is claimed **only** for the HV variant; 48 V MOS stages belong to the BSG variant.

**Working concept in one paragraph.** On secure boot and signed variant binding, the ISG verifies resolver or sensorless position acquisition, DC-link voltage, coolant/thermal headroom, E2E/SecOC health of `PT_ISG_TorqueCmd` from `ECU-PT-HCU`/`VCU`, and HVIL/contactor state for the HV variant. Field-oriented torque control (FOC) with field weakening executes the cranking, assist or regen setpoint while a torque-monitoring function checks actual torque against the command within a calibrated tolerance band derived to avoid false unintended-acceleration/deceleration classification ([S-28]). **Power-device protection** (DESAT reporting <2 µs [S-38], isolated gate-driver response 110 ns [S-36], SiC short-circuit withstand 2–3 µs [S-37]) is implemented in analogue gate-driver hardware and is explicitly separated from **vehicle-level torque FTTI** (example values <= 60 ms [S-03], 200 ms [S-05], 750 ms [S-04]). On command/torque deviation, resolver loss, DESAT, overcurrent, coolant loss, HVIL open or E2E failure, the safe-state chain disables gate drive and selects 0-torque control, active short circuit (ASC) or freewheeling per the inverter FSR safe state ([S-04]), requests active discharge on the HV variant, and emits propulsion-unavailable and DTCs.

### 1.1 Placement gate G1–G5 decision for `ECU-PT-ISG`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) and [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-ISG` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Triggered.** Microsecond DESAT/OC hardware protection and tens-of-ms vehicle torque FTTI; HV shock isolation on HV ISG | Retain on `EDGE-LOCAL` MCU plus gate driver with hardware gate inhibit, independent supply, external watchdog and HV-LV barrier |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-B | **Not triggered** for torque loop; applies only to cabin/auxiliary cooling requests | No migration of inverter control to `ZCU-*` |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered** for energy/regen policy | `ECU-PT-HCU`/`VCU` and `ECU-PT-BMS` set limits; ISG enforces local FOC and hardware protection autonomously |
| `G4` | Shared / split logic with supervisor | **Triggered** at HV-JB/BMS interlock and HCU torque command boundary | Safe torque supervision on `EDGE-LOCAL` ISG; `BMS`/`HV-JB` own contactors and HVIL; no Ethernet/CAN Ethernet in the gate-inhibit path |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered** for FOC, resolver decode and SiC/MOS gate-driver safety manual assumptions | Stable AUTOSAR CP R24-11 toolchain; SEooC-FFI assumptions from power-module and gate-driver safety manuals documented per variant |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `EDGE-LOCAL`, engine-front-end / belt-driven or crank-mounted inverter assembly; `EDGE` placement | Direct resolver, phase-current and DC-link sensing;HV variant galvanically isolated from 12 V and from HV bus |
| SoC class | `AURIX TC3x` lockstep MCU + isolated gate driver; **48 V BSG**: low-voltage MOS power stages; **HV ISG**: 400/800 V SiC power modules *(G-06 correction)* | SiC claimed only for HV variant; SiC short-circuit withstand 2–3 µs vs ~10 µs IGBT [S-37] |
| Stack | AUTOSAR Classic Platform R24-11, CAN FD (PT-CAN) with E2E Profile 4/11 and SecOC, UDS on DoCAN/DoIP, ISO 26262 hardware safety path, resolver/analogue acquisition | E2E Profile 4 for large/FD PDUs and Profile 11 for 8-byte PDUs [S-17][S-46]; SecOC [S-18]; no SOME/IP in torque loop [S-20] |
| Power / thermal envelope | 12 V electronics supply 9–16 V *(illustrative)*, cold-crank hold-up floor 6 V *(illustrative)*; control electronics 10–25 W steady / 45–70 W peak *(illustrative / assumption)*; junction < 125 deg C *(illustrative)*; 48 V BSG bus *(assumption)* or 400/800 V HV DC link *(illustrative)* | HV variant: UN R100 100 ohm/V DC and 500 ohm/V AC isolation [S-09], FMVSS 305 [S-10], active discharge <1 s after HVIL open [S-11]; the 48 V variant has no HV contactor/HVIL requirement |
| Memory / CPU budget | 2–4 MB Flash, 256–512 KB RAM *(assumption)*; ASIL-D task set <= 60 percent CPU at 100–200 µs current-loop and 5–10 ms torque-supervision cage *(assumption)* | Static allocation, bounded FOC and state machines, no dynamic memory in ASIL-D partition |
| Safety target | `ASIL-D` *(illustrative pending OEM HARA)* for unintended acceleration/reverse torque; `ASIL-C` for unintended braking torque; `ASIL-A` for loss of drive torque (inverter SG examples [S-04]) | ISO 26262-3 goal-based attribution [S-01]; power-device protection time separated from vehicle-level torque FTTI [S-03][S-04][S-05][S-10]; ISO 21448:2022 for regen/assist appropriateness |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-ISG` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | **Not fitted** (pure BEV has no engine to crank); catalogue entry suppressed unless range-extender derivative | No SWCs instantiated; `ECU-PT-EAXLE`/`MCU` provide propulsion |
| `VAR-PSUV-001` (Premium SUV) | HV ISG with SiC inverter, 400/800 V DC link, crank/assist/regen, HVIL and active discharge *(illustrative)* | All 4 SWCs active; FOC field-weakening map, ASC/freewheeling safe state, BMS/HV-JB interlock |
| `VAR-CVAN-001` (Commercial van) | 48 V BSG with low-voltage MOS inverter, stop-start crank and moderate assist/regen; **no SiC and no HV contactors** (`G-06`) | All 4 SWCs active; 48 V DC-link regulation and low-voltage protection thresholds; HV-only branches disabled by signed variant |

**Trace:** `REQ-PT-CFG-001`..`004`, `REQ-PT-ISG-SAF-001`..`004`, `UC-ISG-01`..`07`, [web-evidence G-06](../web-evidence/01-powertrain-propulsion.md).

---

## 2. Use-Case Catalogue (`UC-ISG-01..07`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-ISG-01` Engine crank and hybrid restart | `ECU-PT-HCU`, `ECU-PT-SSS` | Stop-start or hybrid restart request | Signed variant, 12 V/DC-link within range, resolver valid, no blocking DTC | Crank torque delivered up to speed threshold; engine start confirmed | Gate inhibit, 0-torque / freewheel | `UC-PT-02`; `REQ-PT-ISG-FUN-001` |
| `UC-ISG-02` Torque assist and regenerative recuperation | `ECU-PT-VCU`, `ECU-PT-HCU`, `ECU-PT-BMS` | Driver pedal / decel with BMS regen power limit | BMS and ESC limits valid E2E/SecOC | Assist or regen torque within inverter and BMS envelopes | `MDiff`/torque zero, gate inhibit | `REQ-PT-ISG-FUN-002`, `REQ-PT-ISG-IF-001` |
| `UC-ISG-03` DESAT / short-circuit hardware trip | Gate driver, power stage | DESAT within <2 µs reporting [S-38] / 110 ns response [S-36] | Gate driver armed | Soft turn-off, two-level turn-off to limit V_DS overshoot [S-37], DTC set | Gate inhibit + ASC/freewheel per FSR | `REQ-PT-ISG-SAF-003`, `REQ-PT-ISG-PERF-001` |
| `UC-ISG-04` Torque plausibility and unintended torque prevention | Torque monitor SWC | Actual torque outside command tolerance *(illustrative, derived per [S-28])* for debounce | Resolver and phase current plausible | Torque zero and propulsion-unavailable flag to VCU/HCU | 0-torque control or ASC/freewheel | `REQ-PT-ISG-SAF-001` |
| `UC-ISG-05` HVIL open, precharge and active discharge (HV variant) | `ECU-PT-BMS`, `ECU-PT-HV-JB`, HVIL loop | HVIL interruption or isolation below UN R100 limit | HV bus energised or energising | Gate inhibit, contactors open via BMS/HV-JB, active discharge <1 s [S-11] | HV de-energised, torque zero | `REQ-PT-ISG-SAF-002`, `REQ-PT-ISG-ENV-002` |
| `UC-ISG-06` Workshop diagnostics and inverter self-test | Authorised tester via DoIP/CAN FD gateway | UDS `0x10 0x03`, `0x27` or `0x29` | HV de-energised / 12 V isolated, safe standstill | RID `0x0501` gate-drive and active-discharge test, DID `0xF4B1` state readout | Abort test on any HV or torque fault | `REQ-PT-ISG-DIA-003`, `REQ-PT-ISG-SEC-002` |
| `UC-ISG-07` SOTIF inappropriate regen on low-adhesion / cold battery | VCU, BMS, wheel speeds | Regen request while BMS cold-charge limit or low-µ active | No E/E fault, intended function active | Regen capped by BMS/ESC; no wheel lock or unintended deceleration | Torque zero if plausibility breached | ISO 21448:2022; `REQ-PT-ISG-SAF-004` |

---

## 3. Mandatory Requirement Types (8 Groups, 28 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Traceability follows [D1 domain](../domains/01-powertrain-propulsion.md) §3 and [web-evidence](../web-evidence/01-powertrain-propulsion.md) §4 `G-06`/`G-10`.

### 3.1 Functional requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-ISG-FUN-001` | The ISG function shall deliver cranking and restart torque from `ECU-PT-HCU`/`SSS` commands with resolver-based rotor position synchronisation. | `UC-ISG-01`; D1 §3.1 | `ATP-ISG-001`, `ITP-ISG-001` | **Status**: Approved |
| `REQ-PT-ISG-FUN-002` | The ISG function shall execute torque assist and regenerative torque within BMS power limits and VCU/HCU request envelopes. | `UC-ISG-02` | `ITP-ISG-001`, `ITP-ISG-002` | **Status**: Approved |
| `REQ-PT-ISG-FUN-003` | The ISG function shall regulate DC-link voltage during regen and assist within inverter current/voltage limits. | `UC-ISG-02` | `ITP-ISG-002`, `UTP-ISG-002` | **Status**: Approved |
| `REQ-PT-ISG-FUN-004` | The ISG function shall select 0-torque control, ASC or freewheeling as its FSR-defined safe state and request active discharge on the HV variant. | [S-04] inverter FSR safe states [S-11] | `STP-ISG-002`, `ITP-ISG-003` | **Status**: Approved |

### 3.2 Performance / timing requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-ISG-PERF-001` | Gate-driver DESAT detection and hardware gate inhibit shall occur in <2 µs reporting class [S-38] with 110 ns class response [S-36], within SiC SCWT 2–3 µs [S-37] on HV variant. | Web-evidence §3 [S-36][S-37][S-38] | `STP-ISG-002`, `STP-ISG-005` | **Status**: Approved |
| `REQ-PT-ISG-PERF-002` | Vehicle-level unintended torque prevention shall meet FTTI <= 60 ms *(sourced example [S-03])* pending OEM HARA budget split; this is distinct from `REQ-PT-ISG-PERF-001`. | `G-10`, [S-03][S-04][S-05] | `ATP-ISG-002`, `STP-ISG-001` | **Status**: Approved |
| `REQ-PT-ISG-PERF-003` | Command-decode, plausibility and torque-monitor functions shall complete within 200 ms *(example architecture [S-05])* or tighter OEM FTTI allocation *(assumption)*. | Web-evidence §3 [S-05] | `ITP-ISG-001`, `UTP-ISG-001` | **Status**: Approved |
| `REQ-PT-ISG-PERF-004` | HV active discharge shall complete in less than 1 s after contactor open / HVIL interruption [S-11]. | Web-evidence §3 [S-11] | `STP-ISG-002`, `ITP-ISG-003` | **Status**: Approved |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-ISG-SAF-001` | **Safety Goal `SG-PT-ISG-001`:** avoid unintended acceleration or reverse torque; `ASIL-D` *(illustrative)*, FTTI <= 60 ms *(sourced example [S-03])*, safe state 0-torque control / ASC / freewheel. | ISO 26262-3 [S-01], [S-03][S-04] | `HAZ-ISG-001`, `ATP-ISG-002`, `STP-ISG-001` | **Status**: Approved |
| `REQ-PT-ISG-SAF-002` | **Safety Goal `SG-PT-ISG-002`:** HV variant shall not leave DC link energised on HVIL open or isolation fault; `ASIL-B/D` *(illustrative)*, isolation >= 100 ohm/V DC and 500 ohm/V AC [S-09][S-10]. | UN R100 [S-09], FMVSS 305 [S-10], [S-11] | `HAZ-ISG-002`, `STP-ISG-002` | **Status**: Approved |
| `REQ-PT-ISG-SAF-003` | DESAT, overcurrent, overtemperature and resolver loss shall trigger independent hardware gate inhibit and soft/two-level turn-off within power-device protection time. | [S-36][S-37][S-38] | `ITP-ISG-003`, `UTP-ISG-003` | **Status**: Approved |
| `REQ-PT-ISG-SAF-004` | Intended regen/assist on low-adhesion or cold-battery conditions shall be bounded by BMS and ESC limits to prevent SOTIF unintended deceleration; safe torque zero on plausibility breach. | ISO 21448:2022; `UC-ISG-07` | `ATP-ISG-004`, `HAZ-ISG-003` | **Status**: Approved |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / SecOC)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-ISG-SEC-001` | Signed A/B inverter calibration and variant binding (48 V BSG vs HV ISG) shall enforce anti-rollback under UN R156 01 series. | UN R156 01 series in force 2026-06-04 | `STP-ISG-004`, `ITP-ISG-004` | **Status**: Approved |
| `REQ-PT-ISG-SEC-002` | Gate-drive and active-discharge diagnostic routines `0x31` shall require SecurityAccess `0x27` or Authentication `0x29` (ISO 14229-1:2026), HV de-energisation and standstill. | ISO 14229-1:2026; `UC-ISG-06` | `ITP-ISG-004`, `UTP-ISG-004` | **Status**: Approved |
| `REQ-PT-ISG-SEC-003` | `PT_ISG_TorqueCmd` and BMS limit PDUs shall be E2E- and SecOC-protected; failed freshness/MAC shall command torque zero and never be treated as a valid zero or assist request. | AUTOSAR E2E [S-17], SecOC [S-18] | `ITP-ISG-001`, `ITP-ISG-003` | **Status**: Approved |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-ISG-DIA-001` | The ISG shall report `P0A93` (inverter coolant temperature performance), `U0100` (lost comm VCU/HCU), `U0293` (lost comm BMS/HV-JB) and manufacturer-specific `P1A51`..`P1A53` *(illustrative)* with freeze frame. | SAE J2012:202509 [S-26], ISO 15031-6 [S-27] | `ITP-ISG-003` | **Status**: Approved |
| `REQ-PT-ISG-DIA-002` | DESAT/OC hardware trips, resolver loss and torque-monitor violations shall latch safety events readable via `0x19` and block torque enable until service reset. | `UC-ISG-03`, `UC-ISG-04` | `ITP-ISG-003`, `UTP-ISG-003` | **Status**: Approved |
| `REQ-PT-ISG-DIA-003` | UDS `0x10`, `0x19`, `0x22`, `0x2E`, `0x31` shall expose DID `0xF4B1` and RID `0x0501` via DoIP/CAN FD gateway. | ISO 14229-1:2026, ISO 13400 | `ITP-ISG-004` | **Status**: Approved |

### 3.6 Configuration / variant requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-ISG-CFG-001` | Signed variant shall select 48 V BSG MOS inverter or HV ISG SiC inverter; SiC-specific protection and HVIL branches shall be absent on 48 V. | `G-06` | `ATP-ISG-003`, `STP-ISG-004` | **Status**: Approved |
| `REQ-PT-ISG-CFG-002` | ISG function shall be suppressed on `VAR-CEV-001` unless an explicit range-extender derivative is signed. | `REQ-PT-CFG-001` | `ATP-ISG-003` | **Status**: Approved |
| `REQ-PT-ISG-CFG-003` | FSR safe-state selection (0-torque control vs ASC vs freewheeling), crank torque limit and regen envelope shall be signed and variant-bound. | [S-04] FSR allocation | `STP-ISG-004`, `ITP-ISG-003` | **Status**: Approved |
| `REQ-PT-ISG-CFG-004` | Cranking, assist and regen priorities shall be fixed at build time and not alterable by a diagnostic or OTA payload alone. | ISO 26262-6; `UC-ISG-01` | `STP-ISG-001`, `ITP-ISG-004` | **Status**: Approved |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-ISG-IF-001` | `PT_ISG_TorqueCmd`, actual torque, DC-link voltage, speed and inverter status shall be exchanged over CAN FD with E2E Profile 4 for large/FD PDUs and Profile 11 for 8-byte PDUs, big-endian *(assumption)*. | [S-17][S-44][S-46] | `ITP-ISG-001` | **Status**: Approved |
| `REQ-PT-ISG-IF-002` | HV variant shall interface `ECU-PT-BMS`/`ECU-PT-HV-JB` for HVIL state, precharge confirmation, contactor state and active-discharge command; 48 V variant uses low-voltage enable and current-limit handoff. | `G-06`, [S-08][S-11] | `ITP-ISG-003` | **Status**: Approved |
| `REQ-PT-ISG-IF-003` | Resolver/phase-current/DC-link analogue inputs and gate-driver DESAT/OC/OT fault pins shall be hardware-connected with independent inhibit path. | [S-36][S-38] | `STP-ISG-005`, `ITP-ISG-003` | **Status**: Approved |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-ISG-ENV-001` | Control electronics and gate driver shall meet UN R10 immunity/emissions including ISO 7637-2 transients and high dv/dt switching EMC. | UN R10 [S-50]; ISO 16750 excludes EMC | `STP-ISG-005` | **Status**: Approved |
| `REQ-PT-ISG-ENV-002` | HV variant shall meet UN R100 / FMVSS 305 isolation and HVIL reconnection prevention; coolant loss shall trigger thermal derate and gate inhibit. | [S-09][S-10][S-40][S-41] | `STP-ISG-002`, `STP-ISG-005` | **Status**: Approved |
| `REQ-PT-ISG-ENV-003` | 12 V electronics standby shall align with 60–140 µA SBC class *(sourced [S-32][S-33])* and survive 6 V cold-crank hold-up *(illustrative)*. | `G-14` | `STP-ISG-005` | **Status**: Approved |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries `**Status**: Approved` before its paired test plan executes, and each test plan carries an explicit `**Implements**:` directive.

| Level | Artefact ID | Statement / design constraint | Paired test | Gate | `**Implements**:` |
|---|---|---|---|---|---|
| `DOM` | `DOM-ISG-001` | D1 cranking, assist and regen via electric machine with variant-correct 48 V MOS or HV SiC inverter technology. | `ATP-ISG-001` | **Status**: Approved | `REQ-PT-ISG-FUN-001`..`004` |
| `SYS.1` | `SYS1-ISG-001` | Vehicle-level torque and HV safety intent: avoid unintended acceleration/reverse torque (ASIL-D illustrative) and HV energisation on HVIL/isolation fault. | `ATP-ISG-002` | **Status**: Approved | `DOM-ISG-001` |
| `HAZ` | `HAZ-ISG-001` | Hazard `H-PT-ISG-01`: unintended crank/assist torque; `SG-PT-ISG-001` `ASIL-D` *(illustrative)*, FTTI <= 60 ms *(sourced [S-03])*. | `ATP-ISG-002` | **Status**: Approved | `SYS1-ISG-001` |
| `HAZ` | `HAZ-ISG-002` | Hazard `H-PT-ISG-02`: HV shock from energised DC link after isolation/HVIL fault; `ASIL-B/D` *(illustrative)*, UN R100 [S-09]. | `ATP-ISG-003` | **Status**: Approved | `SYS1-ISG-001` |
| `HAZ` | `HAZ-ISG-003` | SOTIF `H-PT-ISG-03`: inappropriate regen/assist without E/E fault on low-µ or cold battery. | `ATP-ISG-004` | **Status**: Approved | `SYS1-ISG-001` |
| `SYS.2` | `SYS2-ISG-001` | Allocate FOC, crank/regen state, torque monitor, gate protection and HV interlock handling to `EDGE-LOCAL` (`G1`/`G4`); separate power-device protection from vehicle torque FTTI. | `STP-ISG-001`..`004` | **Status**: Approved | `HAZ-ISG-001`, `HAZ-ISG-002`, `HAZ-ISG-003` |
| `HWE` | `HWE-ISG-001` | Lockstep MCU, resolver/current/DC-link AFE, isolated gate driver with DESAT <2 µs [S-38] / 110 ns [S-36], hardware gate inhibit, active-discharge path, HV barrier and hold-up supply. | `STP-ISG-005` | **Status**: Approved | `SYS2-ISG-001` |
| `SWE.1` | `SWE1-ISG-001` | SSR: command plausibility, E2E/SecOC check, dual-inverted enable, FSR safe-state selection, Dem reporting, variant separation (48 V vs HV). | `ITP-ISG-001`, `UTP-ISG-001` | **Status**: Approved | `SYS2-ISG-001`, `HWE-ISG-001` |
| `SWE.2` | `SWE2-ISG-001` | AUTOSAR CP R24-11 partition of 4 SWCs with RTE/VFB, E2E Transformer, SecOC, WdgM, Dem/DCM; FFI between ASIL-D torque supervision and QM calibration/thermal loops. | `ITP-ISG-003`, `ITP-ISG-004` | **Status**: Approved | `SWE1-ISG-001` |
| `SWE.3` | `SWE3-ISG-001` | Module design: `IsgFoc_Run`, `CrankArb_Run`, `SafeGate_Run`, `DesatGuard_Run` with bounded state machines and explicit fail-safe branch. | `UTP-ISG-002`, `UTP-ISG-003` | **Status**: Approved | `SWE2-ISG-001` |
| `SWE.4` | `SWE4-ISG-001` | MISRA C:2025 / CERT C implementation: static allocation, bounded loops, saturating torque and current arithmetic, E2E status validation before use, no dynamic memory in ASIL-D partition. | `UTP-ISG-004` | **Status**: Approved | `SWE3-ISG-001` |

```mermaid
flowchart LR
  DOM["DOM ISG 001"] --> SYS1["SYS1 ISG 001"]
  SYS1 --> HAZ1["HAZ ISG 001"]
  SYS1 --> HAZ2["HAZ ISG 002"]
  SYS1 --> HAZ3["HAZ ISG 003"]
  HAZ1 --> SYS2["SYS2 ISG 001"]
  HAZ2 --> SYS2
  HAZ3 --> SYS2
  SYS2 --> HWE["HWE ISG 001"]
  SYS2 --> SWE1["SWE1 ISG 001"]
  SWE1 --> SWE2["SWE2 ISG 001"]
  SWE2 --> SWE3["SWE3 ISG 001"]
  SWE3 --> SWE4["SWE4 ISG 001"]
  ATP["ATP ISG 001 to 004"] -. verifies .-> HAZ1
  ATP -. verifies .-> HAZ2
  ATP -. verifies .-> HAZ3
  STP["STP ISG 001 to 005"] -. verifies .-> SYS2
  STP -. verifies .-> HWE
  ITP["ITP ISG 001 to 004"] -. verifies .-> SWE2
  UTP["UTP ISG 001 to 004"] -. verifies .-> SWE4
```

### 4.1 SWE.4 torque-command safety gate (MISRA C:2025 / CERT C oriented)

```c
/* SWC-PT-ISG-SAFEGATE: command plausibility and FSR safe state */
#include <stdint.h>
#include "Isg_SafetyTypes.h"

Isg_SafeOut_t Isg_SafeGate(const Isg_Cmd_t *cmd, float actual_nm,
                           uint8_t e2e_ok, uint8_t secoc_ok, uint8_t hw_trip)
{
    Isg_SafeOut_t out = { 0.0f, ISG_SAFE_ZERO_TORQUE, 0U }; /* fail-safe */
    float delta;
    if ((cmd == NULL) || (e2e_ok == 0U) || (secoc_ok == 0U) || (hw_trip != 0U)) {
        out.state = ISG_SAFE_GATE_INHIBIT;
        return out;
    }
    if ((cmd->torque_nm < ISG_MIN_TQ_NM) || (cmd->torque_nm > ISG_MAX_TQ_NM)) {
        out.state = ISG_SAFE_GATE_INHIBIT;
        return out;
    }
    delta = Isg_AbsF(actual_nm - cmd->torque_nm);
    if (delta > ISG_TQ_TOL_NM) { /* tolerance per OEM HARA and SAE 2023-01-0548 */
        out.state = ISG_SAFE_ASC_OR_FREEWHEEL;
        return out;
    }
    out.torque_nm = cmd->torque_nm;
    out.state = ISG_STATE_ACTIVE;
    out.enable = ISG_ENABLE_WORD;
    return out;
}
```

**Trace:** `REQ-PT-ISG-SAF-001`, `REQ-PT-ISG-FUN-004`, `SWE4-ISG-001`, `UTP-ISG-004`.

---

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
  HCU["ECU PT HCU and SSS crank restart"] --> VCU["ECU PT VCU torque coordinator"]
  VCU --> FOC["SWC PT ISG FOC"]
  HCU --> CRANK["SWC PT ISG CRANK"]
  BMS["ECU PT BMS power limits and HVIL"] --> SAFE["SWC PT ISG SAFEGATE"]
  HJB["ECU PT HV JB contactors"] --> SAFE
  ESC["ECU CH ESC regen truncation"] --> CRANK
  CRANK --> FOC
  SAFE --> FOC
  DESAT["SWC PT ISG DESAT"] --> SAFE
  FOC --> INV["48 V MOS or HV SiC inverter and e-machine"]
  INV --> DESAT
  INV --> CRANK
  SAFE --> DEM["Dem and DCM UDS DoIP"]
  DEM --> TEST["Authorised workshop tester"]
```

```mermaid
flowchart LR
  subgraph APP["AUTOSAR CP R24-11 Application Layer"]
    FOC["SWC PT ISG FOC ASIL D"]
    CRANK["SWC PT ISG CRANK ASIL D"]
    SAFE["SWC PT ISG SAFEGATE ASIL D"]
    DESAT["SWC PT ISG DESAT ASIL D"]
  end
  subgraph RTE["RTE and VFB with E2E Transformer"]
    E2E["E2E Profile 4 and 11"]
    SECOC["SecOC MAC and freshness"]
  end
  subgraph BSW["Basic Software"]
    WDGM["WdgM and WdgIf"]
    DEM["Dem and DCM"]
    COM["CAN FD COM and PduR"]
    HSM["HSM secure boot and keys"]
  end
  subgraph HW["Hardware"]
    RES["Resolver and phase current AFE"]
    GD["Isolated gate driver DESAT and soft turn off"]
    PWR["48 V MOS or HV SiC power stage"]
    ACT["Active discharge and hardware gate inhibit"]
  end
  CRANK --> E2E
  SAFE --> E2E
  FOC --> GD
  GD --> PWR
  PWR --> RES
  DESAT --> GD
  DESAT --> ACT
  SAFE --> ACT
  E2E --> SECOC
  SECOC --> COM
  WDGM --> SAFE
  WDGM --> GD
  HSM --> SECOC
  DEM --> COM
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> SAFE_STATE : boot_or_variant_or_hvil_fail
  INIT --> IDLE : config_ok_and_dclink_valid
  IDLE --> CRANK : hcu_restart_request
  IDLE --> ASSIST_REGEN : vcu_torque_request_and_bms_limits_ok
  CRANK --> ASSIST_REGEN : engine_start_confirmed
  ASSIST_REGEN --> DC_REG : dclink_regulation_active
  DC_REG --> ASSIST_REGEN : dclink_recovered
  CRANK --> SAFE_STATE : crank_abort_or_resolver_loss
  ASSIST_REGEN --> SAFE_STATE : torque_deviation_or_desat_or_e2e_loss
  DC_REG --> SAFE_STATE : overcurrent_or_coolant_loss
  SAFE_STATE --> INIT : fault_cleared_and_service_reset
  SAFE_STATE --> [*]
```

**Trace:** `REQ-PT-ISG-SAF-001`..`003`, `REQ-PT-ISG-IF-001`, `UC-ISG-01`..`UC-ISG-06`.

---

## 6. Per-SWC Design (4 SWCs)

Each SWC specifies ID, responsibility, AUTOSAR CP/AP partitioning, signal/service contract, block architecture, decision flowchart with explicit fail-safe branch, and interaction sequence.

### 6.1 `SWC-PT-ISG-FOC` — Field-Oriented Control and Field Weakening

**Responsibility:** resolver-based rotor angle/speed estimation, Clarke/Park current control, MTPA and field weakening, torque-to-current command within DC-link and thermal limits. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* SWC on fast current-loop task. **Contract:** inputs `Isg_TorqueCmd_nm`, `Resolver_Angle`, `Idq_Feedback_A`, `Vdc_V`, `Inv_Temp_degC`; outputs `Gate_Duty_ABC`, `Isg_ActualTorque_nm`, `Isg_FocFault`.

```mermaid
flowchart LR
  RES["Resolver angle and speed"] --> PARK["Clarke Park transform"]
  CUR["Phase current feedback"] --> PARK
  TQ["Clamped torque command"] --> MTPA["MTPA and field weakening"]
  VDC["DC link voltage"] --> MTPA
  PARK --> PI["Current PI controllers"]
  MTPA --> PI
  PI --> PWM["Bounded SVPWM and deadtime"]
  PWM --> GD["Isolated gate driver"]
  GD --> INV["Inverter and machine"]
  INV --> CUR
```

```mermaid
flowchart TD
  RUN["IsgFoc_Run 100 to 200 us"] --> RESOK["Resolver and current plausible"]
  RESOK -->|no| SAFE["Gate inhibit and zero torque"]
  RESOK -->|yes| VDCCHK["DC link and temp within envelope"]
  VDCCHK -->|no| SAFE
  VDCCHK -->|yes| FW["Compute Id Iq with field weakening"]
  FW --> SAT["Saturate current and duty"]
  SAT --> DRV["Emit bounded SVPWM"]
  DRV --> MON["Actual torque within tolerance"]
  MON -->|no| SAFE
  MON -->|yes| PUB["Publish actual torque"]
  SAFE --> DTC["Report resolver or torque fault"]
```

```mermaid
sequenceDiagram
  participant SAFE as "SWC PT ISG SAFEGATE"
  participant FOC as "SWC PT ISG FOC"
  participant HW as "Gate driver and power stage"
  SAFE->>FOC: "Validated torque command and enable"
  FOC->>HW: "Bounded SVPWM gate duties"
  HW-->>FOC: "Phase current and DC link feedback"
  alt resolver loss or torque deviation
    FOC->>HW: "Gate inhibit and safe state"
    FOC->>SAFE: "Actual torque fault status"
  else nominal
    FOC->>SAFE: "Actual torque and current headroom"
  end
```

### 6.2 `SWC-PT-ISG-CRANK` — Crank, Restart, Assist and Regen Arbitration

**Responsibility:** execute start/stop and hybrid restart state machine, arbitrate crank priority over assist and regen, enforce BMS regen/charge limits and ESC regen truncation. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* SWC. **Contract:** inputs `Hcu_CrankReq_b`, `Vcu_TorqueReq_nm`, `Bms_ChargeLimit_kW`, `Esc_Truncation_nm`, `EngSpeed_rpm`; outputs `Isg_TorqueReq_nm`, `Isg_Mode`, `Isg_RestartAbort_b`.

```mermaid
flowchart LR
  CR["Hcu_CrankReq_b"] --> PRIO["Crank priority arbiter"]
  VCU["Vcu_TorqueReq_nm"] --> LIM["BMS and ESC envelope clamp"]
  BMS["Bms_ChargeLimit_kW"] --> LIM
  ESC["Esc_Truncation_nm"] --> LIM
  PRIO --> LIM
  ENG["Engine speed feedback"] --> ST["Restart state machine"]
  LIM --> ST
  ST --> OUT["Isg_TorqueReq_nm and mode"]
```

```mermaid
flowchart TD
  RUN["CrankArb_Run 5 ms"] --> E2E["HCU VCU BMS E2E ok"]
  E2E -->|no| SAFE["Torque request zero and restart abort"]
  E2E -->|yes| CRANK["Crank request active"]
  CRANK -->|yes| LIM1["Apply crank torque and timeout limits"]
  CRANK -->|no| LIM2["Clamp assist or regen to BMS and ESC"]
  LIM1 --> ST["State transition with engine speed"]
  LIM2 --> ST
  ST -->|abort or timeout| SAFE
  ST --> OUT["Publish torque request and mode"]
  SAFE --> DTC["Report U0100 U0293 or P1A52"]
```

```mermaid
sequenceDiagram
  participant HCU as "ECU PT HCU or SSS"
  participant BMS as "ECU PT BMS"
  participant SWC as "SWC PT ISG CRANK"
  participant FOC as "SWC PT ISG FOC"
  HCU->>SWC: "Crank request and engine speed"
  BMS->>SWC: "Charge and discharge limits E2E"
  alt crank timeout or comm loss
    SWC->>FOC: "Torque request zero and restart abort"
    SWC->>HCU: "Restart abort status and DTC"
  else valid
    SWC->>FOC: "Crank or assist or regen torque within BMS ESC limits"
  end
```

### 6.3 `SWC-PT-ISG-SAFEGATE` — Torque Plausibility, E2E/SecOC and FSR Safe State

**Responsibility:** verify command/decode plausibility, E2E/SecOC freshness, torque deviation and HV interlock state; select FSR safe state (0-torque control, ASC or freewheeling) and request active discharge. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* SWC. **Contract:** inputs `Vcu_TorqueCmd_nm`, `Isg_ActualTorque_nm`, `E2E_Status`, `SecOC_Status`, `Hvil_Closed_b`, `Hw_Trip_b`; outputs `Isg_GateInhibit_b`, `Isg_SafeState`, `Isg_ActiveDischargeReq_b`, `Isg_SafeStatus`.

```mermaid
flowchart LR
  CMD["Torque command E2E SecOC"] --> CHK["Command range and freshness"]
  ACT["Actual torque and resolver"] --> CMP["Torque deviation monitor"]
  CHK --> CMP
  HV["HVIL and contactor state"] --> CMP
  HW["DESAT and OC hardware trip"] --> CMP
  CMP --> FSR["FSR safe state selector"]
  FSR --> INH["Gate inhibit and active discharge"]
  FSR --> DEM["Dem safety events"]
```

```mermaid
flowchart TD
  RUN["SafeGate_Run 5 ms"] --> AUTH["E2E and SecOC ok"]
  AUTH -->|no| SAFE["Gate inhibit zero torque or ASC freewheel"]
  AUTH -->|yes| HVIL["HVIL and contactor state valid for HV variant"]
  HVIL -->|no| SAFE
  HVIL -->|yes| HW["No DESAT OC or OT hardware trip"]
  HW -->|no| SAFE
  HW -->|yes| TOL["Torque deviation below calibrated tolerance"]
  TOL -->|no| SAFE
  TOL -->|yes| PASS["Allow validated torque command"]
  SAFE --> DIS["Request active discharge on HV variant"]
  SAFE --> DTC["Latch safety DTC and propulsion unavailable"]
```

```mermaid
sequenceDiagram
  participant VCU as "ECU PT VCU"
  participant BMS as "ECU PT BMS and HV JB"
  participant SWC as "SWC PT ISG SAFEGATE"
  participant HW as "Gate driver and active discharge"
  VCU->>SWC: "Torque command with E2E and SecOC"
  BMS->>SWC: "HVIL closed and contactor state"
  alt freshness loss or HVIL open or torque deviation
    SWC->>HW: "Gate inhibit and FSR safe state and active discharge"
    SWC->>VCU: "Propulsion unavailable and torque zero confirmed"
  else valid
    SWC->>VCU: "Torque enable and actual torque status"
  end
```

### 6.4 `SWC-PT-ISG-DESAT` — Power-Stage Protection, Resolver Diagnostics and DTC

**Responsibility:** acquire gate-driver DESAT/OC/OT fault pins, enforce soft/two-level turn-off configuration, diagnose resolver signal loss and phase-current offset, report DTCs and lockouts. **Partition:** AUTOSAR CP R24-11 `ASIL-D` *(illustrative)* SWC with direct hardware safety path. **Contract:** inputs `Gate_DESAT_b`, `Gate_OC_b`, `Inv_Temp_degC`, `Resolver_Health_b`, `PhaseCurr[3]`; outputs `Isg_HwTripReq_b`, `Isg_DTCSet`, `Isg_ProtectStatus`.

```mermaid
flowchart LR
  DESAT["DESAT and OC fault pins"] --> HW["Independent gate inhibit and soft turn off"]
  TEMP["Module temperature"] --> DEB["Debounce and derate"]
  RES["Resolver health"] --> DEB
  CUR["Phase current plausibility"] --> DEB
  DEB --> OUT["HwTripReq and Dem events"]
  HW --> OUT
```

```mermaid
flowchart TD
  RUN["DesatGuard_Run 100 us and 5 ms"] --> PIN["DESAT or OC pin asserted"]
  PIN -->|yes| SAFE["Independent hardware gate inhibit and soft turn off"]
  PIN -->|no| RES["Resolver and current plausible"]
  RES -->|no| SAFE
  RES -->|yes| TEMP["Temperature below derate and trip"]
  TEMP -->|no| DER["Thermal derate then trip if exceeded"]
  TEMP -->|yes| OK["Protection healthy"]
  SAFE --> DTC["Latch P1A51 or P1A53 and lockout"]
```

```mermaid
sequenceDiagram
  participant GD as "Isolated gate driver"
  participant SWC as "SWC PT ISG DESAT"
  participant SAFE as "SWC PT ISG SAFEGATE"
  participant DEM as "Dem and DCM"
  GD->>SWC: "DESAT reporting under 2 us and OC fault pins"
  alt hardware trip
    GD->>GD: "Soft and two level turn off within SiC SCWT"
    SWC->>SAFE: "Isg_HwTripReq_b true"
    SWC->>DEM: "Latch P1A51 and freeze frame"
  else healthy
    SWC->>SAFE: "Protection healthy and thermal derate factor"
  end
```

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0A93` | Inverter coolant temperature / cooling performance insufficient | `SWC-PT-ISG-DESAT`, `SWC-PT-ISG-FOC` | Thermal derate then gate inhibit | `0x19`, `0x22` DID `0xF4B1` |
| `U0100` | Lost communication with `ECU-PT-VCU` / `ECU-PT-HCU` | `SWC-PT-ISG-SAFEGATE`, `SWC-PT-ISG-CRANK` | Torque zero, restart abort | `0x19`, freeze frame |
| `U0293` | Lost communication with `ECU-PT-BMS` / `ECU-PT-HV-JB` (HV variant) | `SWC-PT-ISG-SAFEGATE` | Gate inhibit, active discharge | `0x19`, `0x29` |
| `P1A51` | DESAT or phase short-circuit hardware trip *(illustrative manufacturer-specific)* | `SWC-PT-ISG-DESAT` | Gate inhibit + ASC/freewheel, lockout | `0x19`, `0x31` RID `0x0501` after service reset |
| `P1A52` | Resolver loss or position plausibility fault *(illustrative)* | `SWC-PT-ISG-FOC`, `SWC-PT-ISG-DESAT` | Torque zero, crank abort | `0x19`, `0x22` |
| `P1A53` | Torque command/actual deviation beyond calibrated tolerance *(illustrative)* | `SWC-PT-ISG-SAFEGATE` | FSR safe state + propulsion unavailable | `0x19`, `0x27` |
| `P0562` | System voltage low during crank/BSG 48 V dip *(SAE J2012 wording)* | `SWC-PT-ISG-CRANK` | Crank inhibit, torque zero | `0x19`, `0x22` |

---

## 8. Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
1. **G-06 hardware-variant correction.** The 01c catalogue lists `AURIX TC3x + SiC inverter` for `ECU-PT-ISG` while D1 web-evidence notes 48 V BSG uses low-voltage MOS power stages and SiC belongs to 400/800 V HV traction inverters [S-30][S-37]. `REQ-PT-ISG-CFG-001` splits the two variants: SiC-specific DESAT/active-discharge/HVIL branches exist only on the HV ISG; the 48 V BSG variant uses MOS stages and low-voltage protection without HV contactors.
2. **G-10 separation of protection timescales.** Gate-driver DESAT reporting is specified at <2 µs [S-38] with 110 ns isolated gate-driver response [S-36], SiC short-circuit withstand 2–3 µs and measured detection 622.7 ns–1.544 µs with soft turn-off 1.098–1.943 µs [S-37]. Vehicle-level torque FTTI examples are <= 60 ms [S-03], 200 ms for command decode/plausibility/torque monitor [S-05] and 750 ms user-specified inverter SG1 [S-04], with inverter SG2 ASIL-C and SG3 loss of drive ASIL-A [S-04]. `REQ-PT-ISG-PERF-001`..`003` and `REQ-PT-ISG-SAF-001`..`003` keep these domains separate, rejecting the catalogue's single "microsecond-to-low-millisecond" placeholder.
3. **Torque tolerance and SOTIF.** SAE 2023-01-0548 [S-28] addresses drive-torque command tolerance criteria to avoid false unintended-acceleration/deceleration classification; `ISG_TQ_TOL_NM` is therefore OEM calibration *(illustrative)* and must be derived from HARA and dynamometer data. ISO 21448:2022 covers intended regen/assist hazards without E/E fault (`HAZ-ISG-003`, `UC-ISG-07`).
4. **HV safety and isolation are regulatory, not illustrative.** UN R100 [2024/1955] §5.1.3 [S-09] and FMVSS 305 S5.3(a) [S-10] require 100 ohm/V DC and 500 ohm/V AC isolation; ISO 6469-1/-3 [S-40][S-41] cover RESS and electrical safety; active discharge completes in less than 1 s after HVIL open [S-11]. ISO 26262-3 [S-01] excludes electric shock unless caused by malfunctioning E/E, so HV shock goals rely on UN R100/FMVSS 305 in addition to ISO 26262.
5. **Network, diagnostics and neutrality.** Powertrain AI are Classic Platform optional features [S-20]; no SOME/IP closes the torque loop. E2E Profile 4/11 [S-17][S-46], SecOC [S-18] and CAN FD 17/21-bit CRC [S-44] are optional or PDU-scoped design choices with E2E CRC distinct from link CRC. SAE J2012:202509 [S-26] anchors `P0A93`, `U0100`, `U0293`, `P0562`; `P1A5x` are manufacturer-specific *(illustrative)*. ISO 14229-1:2026 distinguishes `0x27` SecurityAccess from `0x29` Authentication.
6. **Open calibration ledger.** `ISG_TQ_TOL_NM`, `ISG_MIN_TQ_NM`, `ISG_MAX_TQ_NM`, `ISG_DCLINK_MIN_V`, `ISG_DCLINK_MAX_V`, `ISG_CrankingTimeout_ms`, `ISG_DerateStart_degC`, `ISG_Trip_degC`, `ISG_FsrSafeState` (0-torque vs ASC vs freewheel), `ISG_ActiveDischarge_ms` and `ISG_TaskCycle_ms` require OEM HARA, machine/gate-driver safety manuals and inverter bench evidence before production `**Status**: Approved` release.

---

## 9. References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-6:2018, Product development at the software level — https://www.iso.org/standard/68388.html (accessed 2026-12-26)
3. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
4. ISO 21448:2022, Safety of the intended functionality — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
5. UNECE UN Regulation No. 100 [2024/1955], electric power train safety — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202401955 (accessed 2026-12-26)
6. 49 CFR §571.305, FMVSS 305 electric-powered vehicles electrical shock protection — https://www.ecfr.gov/current/title-49/section-571.305 (accessed 2026-12-26)
7. ISO 6469-1:2019, Electrically propelled road vehicles — Safety specifications — Part 1: RESS — https://cdn.standards.iteh.ai/samples/68665/d01b89910b5845adb8e47ee05058c2d6/ISO-6469-1-2019.pdf (accessed 2026-12-26)
8. ISO 6469-3:2021, Electrically propelled road vehicles — Safety specifications — Part 3: Electrical safety — https://www.iso.org/standard/81746.html (accessed 2026-12-26)
9. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
10. AUTOSAR CP R24-11, Specification of SW-C End-to-End Communication Protection Library — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
11. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
12. AUTOSAR FO R24-11, Technical Report on AUTOSAR Features (FO_TR_FEAT_00105) — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_TR_Features.pdf (accessed 2026-12-26)
13. CAN in Automation (CiA), CAN FD: the basic idea — http://can-cia.org/can-knowledge/can-fd-the-basic-idea (accessed 2026-12-26)
14. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
15. ISO 13400, Diagnostic communication over Internet Protocol (DoIP) — https://www.iso.org/standard/77404.html (accessed 2026-12-26)
16. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
17. ISO 15031-6:2015, Diagnostic trouble code definitions — https://www.iso.org/standard/66369.html (accessed 2026-12-26)
18. SAE 2023-01-0548, Mitigating Unintended Acceleration and Deceleration Hazards by Defining Drive Torque Command Tolerance Criteria — https://www.sae.org/articles/mitigating-unintended-acceleration-deceleration-hazards-defining-drive-torque-command-tolerance-criteria-commercial-truck-electric-motor-propulsion-control-systems-2023-01-0548 (accessed 2026-12-26)
19. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
20. UNECE UN Regulation No. 156 (01 series) — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
21. UNECE UN Regulation No. 10, 07 series amendment 4 — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
22. ISO 16750-1:2023 and ISO 16750-2:2023, Environmental conditions and testing — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
23. VDA QMC, Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)
24. [D1 web-evidence corpus](../web-evidence/01-powertrain-propulsion.md) `[S-01]`..`[S-11]`, `[S-17]`..`[S-20]`, `[S-26]`..`[S-28]`, `[S-36]`..`[S-38]`, `[S-40]`..`[S-41]`, `[S-44]`..`[S-46]` (accessed 2026-12-26)

