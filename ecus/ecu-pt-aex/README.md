# ECU-PT-AEX ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-pt-aex.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-pt-aex.md).

# ECU-PT-AEX — Active Exhaust Valve Controller Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-PT-AEX` · **Canonical name:** Active Exhaust Valve Controller · **Domain:** `D1 — Powertrain & Propulsion` · **Layer:** `01d` living engineering handbook  
**Baseline:** [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) row `WEB-B` — `ZCU-RR` / `S32K3` / `LIN` / `QM / ASIL-A` / `ZCU`  
**Parent derivation:** [01-powertrain-propulsion.md](../domains/01-powertrain-propulsion.md) §6 · **Web evidence:** [01-powertrain-propulsion.md](../web-evidence/01-powertrain-propulsion.md) §1.1, §3, §4 `G-03` · **Protocol:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)  
**Decomposition rules:** [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · **Diagram rules:** [ADR-005](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) (`flowchart`, `sequenceDiagram`, `stateDiagram-v2` only; quoted ASCII labels)  
**Legacy handbook index:** [ecus/README.md](../../../ecus/README.md) · **Date / evidence access:** 2026-12-26 · **Gate status:** `**Status**: Approved` for `DOM`..`SWE.4` subject to OEM HARA and emissions-calibration sign-off *(assumption)*

---

## 1. ECU Working Concept, Placement and Envelope

`ECU-PT-AEX` is the pack-of-actuators controller for active exhaust flap and bypass valves on the rear axle zone controller `ZCU-RR`. It drives a LIN 2.2A servo/stepper actuator that positions an exhaust flap to modulate back-pressure, exhaust gas temperature distribution, acoustic character and catalyst/aftertreatment warm-up. It is a **zonal actuator driver**, not an emissions homologation owner: target position, thermal inhibit and diagnostic authority remain with the homologated engine/emissions controller `ECU-PT-ECM` or merged `ECU-PT-PCM` ([web-evidence G-03](../web-evidence/01-powertrain-propulsion.md)). The flap is mechanically spring-biased or held to the **passive-open / minimum-back-pressure** position so that loss of LIN communication, loss of 12 V supply or actuator overcurrent cannot close the exhaust and create excessive back-pressure or Tb exhaust over-temperature.

**Working concept in one paragraph.** On `ZCU-RR` boot, signed variant bindings select the valve geometry, end-stop calibration and LIN diagnostic schedule. The `ZCU-RR` gateway forwards a position request from `ECU-PT-ECM`/`PCM` over CAN FD E2E to the LIN master task; the AEX function validates the heartbeat, end-stop plausibility and exhaust-temperature inhibit, then commands the actuator with closed-loop position feedback (potentiometer or Hall). A thermal inhibit from the emissions controller or a local exhaust-temperature/back-pressure model forces the flap to the passive-open target. Any LIN timeout, galvanic fault, actuator stall, end-stop overcurrent or loss of ZCU supervision drives the fail-safe branch: disable motor H-bridge, verify spring-return/passive-open position where feedback exists, report the fault to `ECU-PT-ECM`/`PCM` for OBD/MIL ownership (UN R154 §5.10 / UN R83 §4.10) and log a UDS DTC. No `ECU-PT-AEX` output may change propulsion torque, contactor state or braking authority (`G2`, `REQ-PT-SAF-007`).

### 1.1 Placement gate G1–G5 decision for `ECU-PT-AEX`

| Gate | Criterion (from [architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) and [D1 domain](../domains/01-powertrain-propulsion.md)) | Assessment for `ECU-PT-AEX` | Placement consequence |
|---|---|---|---|
| `G1` | Hard real-time / ASIL-D loop with sub-20 ms FTTI *(illustrative)* or HV isolation consequence | **Not triggered.** Passive-open spring return is mechanically fail-safe; response window 50–300 ms *(illustrative)* is adequate for exhaust thermal dynamics | No dedicated `EDGE-LOCAL` safety ECU; keep motor drive under `ZCU-RR` |
| `G2` | Regional I/O with 50–300 ms tolerance *(illustrative)*, QM/ASIL-A | **Triggered.** Rear-of-vehicle LIN actuator, temperature and end-stop sensing near the exhaust route | Host on `ZCU-RR` with dedicated LIN transceiver, current-sense and thermal derate; `ZCU` load/thermal interference must not extend the safe-state latency |
| `G3` | Cross-domain optimisation needing vehicle-wide state | **Partially triggered** for acoustic drive-mode and thermal strategy only | `HPC-CENTRAL` / drive-mode policy may advise; `ECU-PT-ECM`/`PCM` retains final command and OBD/MIL authority |
| `G4` | Shared / split logic with supervisor | **Triggered** at the `ZCU-RR` gateway boundary | Separate the ASIL-A *(illustrative)* flap supervision from QM acoustic/valve-position scheduling; fail-silent on CAN FD E2E or ZCU heartbeat loss |
| `G5` | Certified algorithm or supplier IP reuse requiring stable MCU and toolchain | **Triggered** for LIN 2.2A actuator stack and end-stop calibration | Stable AUTOSAR CP R24-11 `ZCU-RR` toolchain; calibration data signed and variant-bound at boot |

### 1.2 Host, SoC class, stack and envelopes

| Attribute | Baseline / derivation | Notes |
|---|---|---|
| Host | `ZCU-RR` regional zone controller, rear exhaust vicinity; catalogue `ZCU` placement | Physically close to rear exhaust flap; LIN trunk length *(assumption)* <= 3 m to limit ground-offset and EMC exposure |
| SoC class | `S32K3` 32-bit automotive MCU with LIN 2.2A / CAN FD and hardware watchdog *(illustrative selection from catalogue)* | Independent eFuse feed from `ECU-EN-EFUSE`; no ASIL-D lockstep requirement for QM/ASIL-A *(illustrative pending OEM HARA)* |
| Stack | AUTOSAR Classic Platform R24-11 on `ZCU-RR`, LIN 2.2A master (19.2 kbit/s *(illustrative)*), CAN FD gateway to `ECU-PT-ECM`/`PCM` with E2E Profile 11 for short PDUs or Profile 4 for longer PDUs, UDS on DoCAN/DoIP via gateway | LIN 2.2A framing with protected identifier and checksum; E2E CRC distinct from CAN FD link CRC per [AUTOSAR_FO_PRS_E2EProtocol.pdf](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| Power / thermal envelope | 12 V nominal LV supply, 9–16 V functional range *(illustrative)*; actuator peak current <= 6 A *(assumption)*, quiescent aligned with 60–140 µA SBC standby class *(sourced class [S-32][S-33] in web-evidence)*; ambient -40..+85 deg C zone class *(illustrative)*, local exhaust-radiant hot-spot derate above 105 deg C *(illustrative)* | Must survive cold-crank hold-up floor 6 V *(illustrative)*; UN R10 / ISO 7637-2 pulses and ISO 16750-1/-2 load endurance (EMC cited separately from ISO 16750) |
| Memory / CPU budget | 16–32 KB Flash, 4–8 KB RAM for AEX partition inside `ZCU-RR` *(assumption)*; 20 ms *(illustrative)* LIN schedule slot, <= 15 percent zone CPU *(assumption)* | Static allocation, bounded position-control loop, no dynamic memory |
| Safety target | `QM` for acoustic/comfort flap scheduling; `ASIL-A` *(illustrative pending OEM HARA)* for preventing stuck-closed flap and exhaust over-temperature; safety goal FTTI 300 ms *(illustrative)* | ISO 26262-9:2018 Clause 5.4.9 / Table 1 FFI between flap safety supervision and QM drive-mode partitions; UN R154/UN R83 OBD ownership stays in `ECU-PT-ECM`/`PCM` |

### 1.3 Variant applicability

Variants follow [01b-vehicle-variants/README.md](../../01b-vehicle-variants/README.md) and D1 allocation:

| Variant | `ECU-PT-AEX` configuration *(assumption)* | Active SWC set and calibration |
|---|---|---|
| `VAR-CEV-001` (Compact EV) | **Not fitted** in pure BEV (no exhaust path); catalogue entry suppressed by `REQ-PT-CFG-001` | No SWCs instantiated; `ZCU-RR` LIN trunk absent |
| `VAR-PSUV-001` (Premium SUV) | Dual exhaust flap or single bypass valve with acoustic drive-mode scheduling; LIN 2.2A actuator with position feedback *(illustrative)* | All 4 SWCs active; acoustic map and thermal inhibit from `ECU-PT-ECM`/`PCM`; OBD diagnosis proxied to emissions ECU |
| `VAR-CVAN-001` (Commercial van) | Single durability-oriented bypass valve for exhaust thermal management and DPF regeneration support *(illustrative)* | `SWC-PT-AEX-FLAPCTL`, `SWC-PT-AEX-THERMINH`, `SWC-PT-AEX-LINDIAG` active; acoustic scheduling disabled; extended thermal derate table |

**Trace:** `REQ-PT-CFG-001`..`004`, `REQ-PT-ENV-001`..`004`, `UC-AEX-01`..`06`, [web-evidence G-03](../web-evidence/01-powertrain-propulsion.md).

---

## 2. Use-Case Catalogue (`UC-AEX-01..06`)

| Use case | Actor | Trigger | Precondition | Postcondition | Safe state | Trace |
|---|---|---|---|---|---|---|
| `UC-AEX-01` Position request execution | `ECU-PT-ECM`/`PCM` via `ZCU-RR` gateway | CAN FD E2E target flap position | `IG_ON`, signed variant valid, ZCU heartbeat alive, no thermal inhibit | Flap at calibrated target within position tolerance *(illustrative +/-5 percent)* | Spring-return passive-open, motor bridge disabled | `UC-PT-08`; `REQ-PT-AEX-FUN-001`, `REQ-PT-AEX-IF-001` |
| `UC-AEX-02` Thermal inhibit and exhaust protection | Exhaust temperature sensor, `ECU-PT-ECM`/`PCM` | Exhaust gas temperature or back-pressure above calibrated threshold *(illustrative)* | Valid temperature source, flap feedback available | Flap forced to passive-open; inhibit latch reported to emissions ECU | Passive-open held until inhibit clears with hysteresis | `REQ-PT-AEX-SAF-001`, `REQ-PT-AEX-PERF-002` |
| `UC-AEX-03` LIN timeout or ZCU heartbeat loss | LIN master / gateway supervisor | Missing valid LIN header for > debounce *(illustrative 50 ms)* or lost ZCU supervision | Actuator powered | Fail-safe passive-open; motor H-bridge off; `U0100`/`U0140` reported to ECM | Passive-open + fail-silent bus | `REQ-PT-AEX-SAF-002`, `REQ-PT-AEX-DIA-002` |
| `UC-AEX-04` Actuator stall, overcurrent and end-stop learn | Actuator current sense, position sensor | Current > threshold *(illustrative 6 A)* or end-stop mismatch | Motor supply valid | End-stop re-learn inhibited; stall DTC sent to ECM for OBD/MIL decision | Motor off, passive-open | `REQ-PT-AEX-FUN-003`, `REQ-PT-AEX-DIA-001` |
| `UC-AEX-05` Workshop diagnostics and flap sweep | Authorised tester via `ZCU-RR` DoIP/CAN FD gateway | UDS `0x10 0x03`, SecurityAccess `0x27` or Authentication `0x29` | Engine off, exhaust cool *(assumption <50 deg C)*, HV/LV safety interlocks respected | Routine `0x31` `0x0401` sweep, DID `0xF4A1` position/fault readout | Abort sweep on temperature or current breach | `REQ-PT-AEX-DIA-003`, `REQ-PT-AEX-SEC-002` |
| `UC-AEX-06` Signed variant and acoustic policy gate | Boot loader, drive-mode supervisor | Reset or OTA A/B activation | HSM signature valid | Acoustic mode enabled only for `VAR-PSUV-001` / `VAR-CVAN-001` with matching ECM calibration | Fall back to passive-open on variant mismatch | `REQ-PT-AEX-CFG-002`, `REQ-PT-AEX-SEC-001` |

---

## 3. Mandatory Requirement Types (8 Groups, 25 Rows)

All numeric thresholds without a cited standard clause are marked *(illustrative)* or *(assumption)*. Requirements trace to [D1 domain](../domains/01-powertrain-propulsion.md) §3 and [web-evidence](../web-evidence/01-powertrain-propulsion.md) §4 `G-01`/`G-03`.

### 3.1 Functional requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AEX-FUN-001` | The AEX function shall command flap position from validated `ECU-PT-ECM`/`PCM` targets with closed-loop position feedback. | `UC-AEX-01`; D1 §3.1 | `ATP-AEX-001`, `ITP-AEX-001` | **Status**: Approved |
| `REQ-PT-AEX-FUN-002` | The AEX function shall force passive-open on any active exhaust thermal inhibit received from the emissions controller. | `UC-AEX-02`; [S-43] thermal trip hierarchy | `STP-AEX-002`, `ITP-AEX-002` | **Status**: Approved |
| `REQ-PT-AEX-FUN-003` | The AEX function shall detect actuator stall, overcurrent and end-stop deviation and report the fault to `ECU-PT-ECM`/`PCM` for OBD ownership. | `G-03`, UN R154 §5.10 [S-23] | `ITP-AEX-003`, `UTP-AEX-002` | **Status**: Approved |
| `REQ-PT-AEX-FUN-004` | The AEX function shall support acoustic/comfort flap modulation only when enabled by signed variant calibration. | `UC-AEX-06`, `REQ-PT-CFG-003` | `ATP-AEX-002`, `ITP-AEX-004` | **Status**: Approved |

### 3.2 Performance / timing requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AEX-PERF-001` | Flap position response to a valid target shall complete within 300 ms *(illustrative)* excluding mechanical slew. | Zonal auxiliary response 50–300 ms *(illustrative)*, web-evidence §3 | `STP-AEX-001`, `ITP-AEX-001` | **Status**: Approved |
| `REQ-PT-AEX-PERF-002` | Passive-safe transition after LIN timeout or thermal inhibit shall complete within 300 ms *(illustrative)*, matching the `ASIL-A` *(illustrative)* FTTI. | `G-01`, `G-02` | `STP-AEX-002`, `ITP-AEX-002` | **Status**: Approved |
| `REQ-PT-AEX-PERF-003` | LIN 2.2A schedule cycle shall be 20 ms *(illustrative)* with bus load below 60 percent *(illustrative)* on the rear LIN trunk. | Web-evidence §3 LIN 20–100 ms class | `STP-AEX-001` | **Status**: Approved |

### 3.3 Safety requirements (ISO 26262 ASIL / FTTI / safe state)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AEX-SAF-001` | **Safety Goal `SG-PT-AEX-001`:** the exhaust flap shall not remain commanded closed under exhaust over-temperature or back-pressure excess; `ASIL-A` *(illustrative)*, FTTI 300 ms *(illustrative)*, safe state passive-open. | ISO 26262-3 safety-goal attribution [S-01]; `G-01` | `HAZ-AEX-001`, `ATP-AEX-003`, `STP-AEX-002` | **Status**: Approved |
| `REQ-PT-AEX-SAF-002` | On loss of ZCU heartbeat, LIN supervision, motor-drive power or actuator feedback plausibility, the function shall enter fail-silent passive-open within FTTI. | ISO 26262-6 safety mechanisms, `G-03` | `ITP-AEX-003`, `UTP-AEX-003` | **Status**: Approved |
| `REQ-PT-AEX-SAF-003` | No AEX output shall command propulsion torque, HV contactors, braking or stability intervention; FFI shall be demonstrated between ASIL-A supervision and QM acoustic scheduling. | `G-02`, `REQ-PT-SAF-007`, ISO 26262-9:2018 Cl. 5.4.9 / Table 1 | `STP-AEX-003`, `ITP-AEX-004` | **Status**: Approved |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156 / SecOC)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AEX-SEC-001` | The AEX calibration and variant dataset shall be signed and verified at `ZCU-RR` boot with anti-rollback under UN R156 01 series. | UN R156 01 series in force 2026-06-04; `REQ-PT-SEC-005` | `STP-AEX-004`, `ITP-AEX-004` | **Status**: Approved |
| `REQ-PT-AEX-SEC-002` | Diagnostic routines `0x31` that move the actuator shall require SecurityAccess `0x27` or Authentication `0x29` (ISO 14229-1:2026) and an engine-off interlock. | ISO 14229-1:2026; `UC-AEX-05` | `ITP-AEX-004`, `UTP-AEX-003` | **Status**: Approved |
| `REQ-PT-AEX-SEC-003` | CAN FD gateway frames carrying exhaust thermal inhibit shall be E2E- and SecOC-protected; unauthenticated position commands shall be ignored fail-silent. | AUTOSAR SecOC [S-18], E2E [S-17] | `ITP-AEX-002`, `ITP-AEX-003` | **Status**: Approved |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AEX-DIA-001` | The AEX function shall report actuator stall, overcurrent and end-stop faults to `ECU-PT-ECM`/`PCM`, which owns OBD DTC, MIL and IUPR/OBM counters. | `G-03`, UN R154 §5.10 [S-23], UN R180 §7.8 [S-25], SAE J2012 [S-26] | `ITP-AEX-003`, `ATP-AEX-004` | **Status**: Approved |
| `REQ-PT-AEX-DIA-002` | DTC `P0475`/`P0478` *(exhaust pressure control valve circuit/high, sourced SAE J2012 wording)*, `U0100` and `U0140` shall be stored with freeze frame in the emissions controller and mirrored as local `ZCU-RR` events. | SAE J2012:202509 [S-26], ISO 15031-6 [S-27] | `ITP-AEX-003` | **Status**: Approved |
| `REQ-PT-AEX-DIA-003` | UDS services `0x10`, `0x19`, `0x22`, `0x2E`, `0x31` and `0x27`/`0x29` shall be reachable via the `ZCU-RR` DoIP/CAN FD diagnostic gateway with DID `0xF4A1` and RID `0x0401`. | ISO 14229-1:2026, ISO 13400 | `ITP-AEX-004` | **Status**: Approved |

### 3.6 Configuration / variant requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AEX-CFG-001` | The AEX function shall be absent on pure BEV `VAR-CEV-001` and present on exhaust-equipped `VAR-PSUV-001` / `VAR-CVAN-001`. | D1 Reality Cross-Check; `G-03` | `ATP-AEX-002`, `STP-AEX-004` | **Status**: Approved |
| `REQ-PT-AEX-CFG-002` | Flap geometry, end-stop calibration, LIN node address and thermal inhibit thresholds shall be bound from a signed variant dataset at boot. | `REQ-PT-CFG-004` | `STP-AEX-004` | **Status**: Approved |
| `REQ-PT-AEX-CFG-003` | Acoustic drive-mode scheduling shall be disabled unless the `ECU-PT-ECM`/`PCM` calibration hash matches the signed AEX variant hash. | `UC-AEX-06` *(assumption)* | `ITP-AEX-004` | **Status**: Approved |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AEX-IF-001` | Position target, actual position, inhibit flag and heartbeat shall be exchanged over CAN FD gateway (E2E Profile 11 for 8-byte PDUs, Profile 4 for larger PDUs, big-endian byte order *(assumption)*). | AUTOSAR E2E [S-17][S-46], CAN FD CRC [S-44] | `ITP-AEX-001`, `ITP-AEX-002` | **Status**: Approved |
| `REQ-PT-AEX-IF-002` | Actuator control and position/temperature feedback shall use LIN 2.2A with protected identifiers, 19.2 kbit/s *(illustrative)* and enhanced checksum. | LIN 2.2A; catalogue stack `LIN` | `STP-AEX-001`, `ITP-AEX-001` | **Status**: Approved |
| `REQ-PT-AEX-IF-003` | Fault reporting to `ECU-PT-ECM`/`PCM` shall carry fault class, debounce counter and freeze-frame trigger without any direct MIL output from `ZCU-RR`. | `G-03` | `ITP-AEX-003` | **Status**: Approved |

### 3.8 Environmental / EMC / thermal / power requirements

| ID | Statement | Rationale / source | Verification | Gate |
|---|---|---|---|---|
| `REQ-PT-AEX-ENV-001` | The actuator driver and LIN transceiver shall meet UN R10 immunity/emissions including ISO 7637-2 transients on 12 V systems. | UN R10 [S-50]; ISO 16750 excludes EMC | `STP-AEX-005` | **Status**: Approved |
| `REQ-PT-AEX-ENV-002` | The `ZCU-RR` AEX partition shall tolerate radiant exhaust heat with local derate above 105 deg C *(illustrative)* without resetting the zone safety supervisor. | `UC-AEX-02`; thermal envelope *(assumption)* | `STP-AEX-005`, `ITP-AEX-002` | **Status**: Approved |
| `REQ-PT-AEX-ENV-003` | Standby current contribution shall align with the 60–140 µA SBC standby class *(sourced [S-32][S-33])* and survive 6 V cold-crank hold-up *(illustrative)*. | `G-14` | `STP-AEX-005` | **Status**: Approved |

---

## 4. V-Model Chain (`DOM` → `SWE.4`) with Paired `ATP` / `STP` / `ITP` / `UTP`

Development artefacts follow [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping; repository convention `SWE.3 = module/detailed design`, `SWE.4 = code-level design`). Every development artefact carries `**Status**: Approved` before its paired test plan executes, and each test plan carries an explicit `**Implements**:` directive to the immediately preceding development level.

| Level | Artefact ID | Statement / design constraint | Paired test | Gate | `**Implements**:` |
|---|---|---|---|---|---|
| `DOM` | `DOM-AEX-001` | D1 exhaust actuation shall support warm-up, thermal protection and acoustics without assuming emissions OBD ownership. | `ATP-AEX-001` | **Status**: Approved | `REQ-PT-AEX-FUN-001`..`004` |
| `SYS.1` | `SYS1-AEX-001` | Vehicle-level exhaust protection intent: no closed-flap induced back-pressure or exhaust over-temperature; UN R154/R83 OBD stays in emissions ECU. | `ATP-AEX-003` | **Status**: Approved | `DOM-AEX-001` |
| `HAZ` | `HAZ-AEX-001` | Hazard `H-PT-AEX-01`: stuck-closed flap leads to excessive back-pressure and thermal damage; `SG-PT-AEX-001` `ASIL-A` *(illustrative)*, FTTI 300 ms *(illustrative)*, passive-open safe state. | `ATP-AEX-003` | **Status**: Approved | `SYS1-AEX-001` |
| `SYS.2` | `SYS2-AEX-001` | Allocate flap control, thermal inhibit, LIN diagnostics and variant gate to `ZCU-RR` (`G2`/`G4`); define CAN FD gateway and LIN contracts; forbid torque/contactor outputs. | `STP-AEX-001`..`004` | **Status**: Approved | `SYS1-AEX-001`, `HAZ-AEX-001` |
| `HWE` | `HWE-AEX-001` | LIN 2.2A transceiver, H-bridge with current sense, position sensor AFE, passive-open spring return, eFuse feed, external watchdog, thermal sensor. | `STP-AEX-005` | **Status**: Approved | `SYS2-AEX-001` |
| `SWE.1` | `SWE1-AEX-001` | SSR: E2E/SecOC check before use, inhibit priority, debounce, fail-silent LIN timeout, Dem reporting and signed calibration gate. | `ITP-AEX-001`, `UTP-AEX-001` | **Status**: Approved | `SYS2-AEX-001`, `HWE-AEX-001` |
| `SWE.2` | `SWE2-AEX-001` | AUTOSAR CP R24-11 partition of 4 SWCs with RTE/VFB, E2E Transformer, SecOC, WdgM, Dem/DCM; ASIL-A/QM FFI boundary. | `ITP-AEX-003`, `ITP-AEX-004` | **Status**: Approved | `SWE1-AEX-001` |
| `SWE.3` | `SWE3-AEX-001` | Module design: `FlapCtl_Run`, `ThermalInhibit_Run`, `LinDiag_Run`, `VarGate_Run`, bounded state machines with explicit fail-safe branch. | `UTP-AEX-002`, `UTP-AEX-003` | **Status**: Approved | `SWE2-AEX-001` |
| `SWE.4` | `SWE4-AEX-001` | MISRA C:2025 / CERT C implementation: static allocation, bounded loops, dual-inverted motor-enable words, E2E status validation before position use, no dynamic memory. | `UTP-AEX-004` | **Status**: Approved | `SWE3-AEX-001` |

**Bidirectional closure:** `ATP` verifies `DOM`/`SYS.1`/`HAZ` intent; `STP` verifies `SYS.2`/`HWE` allocation; `ITP` verifies `SWE.1`/`SWE.2` integration; `UTP` verifies `SWE.3`/`SWE.4` units and defensive code. Reverse links live in the Spec Kit `v-model/traceability-matrix.md` artefact (plain-code reference; never linked as a local-only path).

```mermaid
flowchart LR
  DOM["DOM AEX 001"] --> SYS1["SYS1 AEX 001"]
  SYS1 --> HAZ["HAZ AEX 001"]
  HAZ --> SYS2["SYS2 AEX 001"]
  SYS2 --> HWE["HWE AEX 001"]
  SYS2 --> SWE1["SWE1 AEX 001"]
  SWE1 --> SWE2["SWE2 AEX 001"]
  SWE2 --> SWE3["SWE3 AEX 001"]
  SWE3 --> SWE4["SWE4 AEX 001"]
  ATP["ATP AEX 001 to 004"] -. verifies .-> HAZ
  STP["STP AEX 001 to 005"] -. verifies .-> SYS2
  STP -. verifies .-> HWE
  ITP["ITP AEX 001 to 004"] -. verifies .-> SWE2
  UTP["UTP AEX 001 to 004"] -. verifies .-> SWE4
```

### 4.1 SWE.4 defensive code pattern (MISRA C:2025 / CERT C oriented)

```c
/* SWC-PT-AEX-FLAPCTL: passive-open fail-safe gate */
#include <stdint.h>
#include "Aex_FlapTypes.h"

#define AEX_ENABLE_ACTIVE   0xA5U
#define AEX_ENABLE_INVERSE  0x5AU

Aex_FlapCmd_t Aex_SafeGate(const Aex_Input_t *in, uint16_t e2e_status,
                           uint8_t inhibit, uint16_t lin_age_ms)
{
    Aex_FlapCmd_t cmd = { AEX_POS_PASSIVE_OPEN, 0U, 0U }; /* fail-safe */
    if (in == NULL) { return cmd; }
    if (e2e_status != E2E_OK) { return cmd; }             /* fail-silent */
    if (inhibit != 0U) { return cmd; }                    /* thermal inhibit */
    if (lin_age_ms > AEX_LIN_TIMEOUT_MS) { return cmd; }  /* supervision */
    if (!Aex_PositionPlausible(in->pos_actual)) { return cmd; }
    cmd.position = Aex_ClampPct(in->pos_target, AEX_POS_PASSIVE_OPEN,
                                AEX_POS_MAX_CLOSED);
    cmd.enable = AEX_ENABLE_ACTIVE;
    cmd.enable_inv = (uint8_t)(~AEX_ENABLE_ACTIVE & 0xFFU);
    /* inverse word checked by actuator driver before H-bridge enable */
    if ((cmd.enable ^ cmd.enable_inv) != 0xFFU) {
        cmd.enable = 0U;
        cmd.enable_inv = AEX_ENABLE_INVERSE;
        cmd.position = AEX_POS_PASSIVE_OPEN;
    }
    return cmd;
}
```

**Trace:** `REQ-PT-AEX-SAF-002`, `REQ-PT-AEX-IF-001`, `SWE4-AEX-001`, `UTP-AEX-004`.

---

## 5. ECU Context and Software Architecture

```mermaid
flowchart TD
  ECM["ECU PT ECM or PCM emissions owner"] --> GW["ZCU RR CAN FD gateway"]
  THERM["Exhaust gas temp and backpressure"] --> ECM
  GW --> VAR["SWC PT AEX VARCFG"]
  VAR --> FLAP["SWC PT AEX FLAPCTL"]
  GW --> INH["SWC PT AEX THERMINH"]
  INH --> FLAP
  FLAP --> LIN["LIN 2.2A master"]
  LIN --> ACT["Exhaust flap actuator and position sensor"]
  FLAP --> DIAG["SWC PT AEX LINDIAG"]
  DIAG --> DEM["Dem and DCM DoCAN DoIP via ZCU RR"]
  DEM --> TEST["Authorised workshop tester"]
  DIAG --> ECM
```

```mermaid
flowchart LR
  subgraph APP["AUTOSAR CP R24-11 Application Layer on ZCU RR"]
    VAR["SWC PT AEX VARCFG QM"]
    FLAP["SWC PT AEX FLAPCTL ASIL A"]
    INH["SWC PT AEX THERMINH ASIL A"]
    DIAG["SWC PT AEX LINDIAG QM B"]
  end
  subgraph RTE["RTE and VFB with E2E Transformer"]
    E2E["E2E Profile 11 and 4"]
    SECOC["SecOC MAC and freshness"]
  end
  subgraph BSW["Basic Software"]
    LINIF["LinIf and LinNm"]
    WDGM["WdgM and WdgIf"]
    DEM["Dem and DCM"]
    HSM["HSM secure boot"]
  end
  subgraph HW["Hardware"]
    DRV["H bridge and current sense"]
    POS["Position and NTC inputs"]
    SPR["Passive open spring return"]
  end
  VAR --> E2E
  INH --> E2E
  FLAP --> DRV
  FLAP --> POS
  DRV --> SPR
  DIAG --> LINIF
  DIAG --> DEM
  E2E --> SECOC
  SECOC --> LINIF
  WDGM --> FLAP
  HSM --> VAR
```

```mermaid
stateDiagram-v2
  [*] --> INIT
  INIT --> SAFE_OPEN : boot_or_signature_fail
  INIT --> STANDBY : variant_ok_and_lin_alive
  STANDBY --> POS_CTRL : target_valid_and_inhibit_clear
  STANDBY --> SAFE_OPEN : heartbeat_timeout
  POS_CTRL --> THERMAL_OPEN : exhaust_inhibit_active
  POS_CTRL --> SAFE_OPEN : lin_timeout_or_stall_or_overcurrent
  THERMAL_OPEN --> POS_CTRL : inhibit_cleared_with_hysteresis
  THERMAL_OPEN --> SAFE_OPEN : sensor_plausibility_fault
  SAFE_OPEN --> STANDBY : fault_cleared_and_service_reset
  SAFE_OPEN --> [*]
```

**Trace:** `REQ-PT-AEX-SAF-001`, `REQ-PT-AEX-SAF-003`, `REQ-PT-AEX-IF-001`, `UC-AEX-01`..`UC-AEX-05`.

---

## 6. Per-SWC Design (4 SWCs)

Each SWC specifies ID, responsibility, AUTOSAR CP/AP partitioning, signal/service contract, block architecture, decision flowchart with explicit fail-safe branch, and interaction sequence.

### 6.1 `SWC-PT-AEX-FLAPCTL` — Flap Position Control and Passive-Safe Drive

**Responsibility:** closed-loop position control, end-stop handling, dual-inverted H-bridge enable, passive-open spring-return supervision. **Partition:** AUTOSAR CP R24-11 `ASIL-A` *(illustrative)* application SWC on `ZCU-RR`. **Contract:** inputs `Aex_PosTarget_pct`, `Aex_PosActual_pct`, `Aex_Inhibit_b`, `Aex_LinAge_ms`; output `Aex_HBridgeCmd`, `Aex_PosActual_pct`, `Aex_DrvFault`.

```mermaid
flowchart LR
  TGT["Aex_PosTarget_pct with E2E"] --> GATE["Safe gate and plausibility"]
  POS["Aex_PosActual_pct"] --> GATE
  GATE --> PI["Bounded position controller"]
  PI --> LIM["Slew and duty clamp"]
  LIM --> EN["Dual inverted H bridge enable"]
  EN --> ACT["Actuator and passive open spring"]
  ACT --> POS
  GATE --> DEM["Dem stall and timeout events"]
```

```mermaid
flowchart TD
  START["FlapCtl_Run 20 ms"] --> E2E["E2E and heartbeat valid"]
  E2E -->|no| SAFE["Disable H bridge and passive open"]
  E2E -->|yes| INH["Thermal inhibit clear"]
  INH -->|no| SAFE
  INH -->|yes| PLAUS["Position sensor plausible"]
  PLAUS -->|no| SAFE
  PLAUS -->|yes| CURR["Motor current below stall limit"]
  CURR -->|no| SAFE
  CURR -->|yes| DRV["Closed loop to target with slew clamp"]
  SAFE --> DTC["Report DTC and fail silent"]
```

```mermaid
sequenceDiagram
  participant ECM as "ECU PT ECM or PCM"
  participant GW as "ZCU RR gateway E2E"
  participant SWC as "SWC PT AEX FLAPCTL"
  participant DRV as "H bridge and actuator"
  ECM->>GW: "Target position and inhibit over CAN FD"
  GW->>SWC: "Checked position target and inhibit"
  alt inhibit or E2E or stall fault
    SWC->>DRV: "H bridge off and passive open target"
    SWC->>ECM: "Fault status and freeze frame trigger"
  else valid request
    SWC->>DRV: "Bounded duty and dual inverted enable"
    DRV-->>SWC: "Position and current feedback"
    SWC->>ECM: "Actual position and health"
  end
```

### 6.2 `SWC-PT-AEX-THERMINH` — Exhaust Thermal Inhibit and Back-Pressure Guard

**Responsibility:** evaluate exhaust gas temperature and back-pressure estimate, enforce inhibit priority above acoustic requests, provide hysteresis for exit from inhibit. **Partition:** AUTOSAR CP R24-11 `ASIL-A` *(illustrative)* SWC. **Contract:** inputs `Aex_ExhTemp_degC`, `Aex_BackPress_kPa`, `Ecm_ThermalInhibit_b`; output `Aex_Inhibit_b`, `Aex_InhibitReason`.

```mermaid
flowchart LR
  T["Exhaust temp and backpressure"] --> PL["Range and plausibility"]
  ECMI["ECM inhibit flag E2E"] --> ARB["Inhibit arbiter max priority"]
  PL --> ARB
  MOD["Local thermal model"] --> ARB
  ARB --> HYST["Hysteresis and debounce"]
  HYST --> OUT["Aex_Inhibit_b"]
  HYST --> DEM["Dem thermal events"]
```

```mermaid
flowchart TD
  RUN["ThermalInhibit_Run 20 ms"] --> VALID["Temp and pressure valid"]
  VALID -->|no| SAFE["Assert inhibit and passive open"]
  VALID -->|yes| LIMIT["Any limit exceeded or ECM inhibit"]
  LIMIT -->|yes| SAFE
  LIMIT -->|no| HYST["Clear inhibit only after hysteresis"]
  HYST --> PASS["Allow calibrated target"]
  SAFE --> REPORT["Report thermal inhibit reason"]
```

```mermaid
sequenceDiagram
  participant ECM as "ECU PT ECM or PCM"
  participant SWC as "SWC PT AEX THERMINH"
  participant CTL as "SWC PT AEX FLAPCTL"
  ECM->>SWC: "Exhaust temp and Ecm_ThermalInhibit_b"
  SWC->>SWC: "Plausibility check and local thermal model"
  alt over limit or ECM inhibit
    SWC->>CTL: "Aex_Inhibit_b true passive open"
    SWC->>ECM: "Thermal inhibit confirmed"
  else within limits
    SWC->>CTL: "Inhibit false after hysteresis"
  end
```

### 6.3 `SWC-PT-AEX-LINDIAG` — LIN 2.2A Supervision and OBD Fault Proxy

**Responsibility:** LIN header scheduling, response timeout and checksum supervision, actuator fault aggregation and transmission to `ECU-PT-ECM`/`PCM` for OBD/MIL ownership. **Partition:** AUTOSAR CP R24-11 QM/ASIL-A *(illustrative)* SWC plus `LinIf`/`Dem`/`Dcm` BSW. **Contract:** inputs `Aex_LinFrameStatus`, `Aex_DrvFault`; outputs `Aex_FaultReport`, `Aex_LinAge_ms`, UDS DID `0xF4A1` and RID `0x0401`.

```mermaid
flowchart LR
  LIN["LIN 2.2A transceiver"] --> CHK["PID checksum and timeout"]
  CHK --> AGG["Fault aggregator and debounce"]
  AGG --> REP["CAN FD fault report to ECM"]
  AGG --> DCM["Dcm DID 0xF4A1 and RID 0x0401"]
  DCM --> TEST["Workshop tester"]
```

```mermaid
flowchart TD
  RUN["LinDiag_Run 20 ms"] --> RESP["LIN response valid and checksum ok"]
  RESP -->|no| SAFE["Age counter increment and fail silent"]
  RESP -->|yes| DEB["Debounce actuator fault bits"]
  DEB -->|fault confirmed| REPORT["Report P0475 P0478 or U0140 to ECM"]
  DEB -->|no fault| OK["Publish health and age zero"]
  SAFE --> REPORT
```

```mermaid
sequenceDiagram
  participant LIN as "LIN 2.2A actuator"
  participant SWC as "SWC PT AEX LINDIAG"
  participant ECM as "ECU PT ECM or PCM"
  participant TST as "Workshop tester"
  LIN->>SWC: "Position temperature and fault response"
  alt checksum or timeout failure
    SWC->>ECM: "Fail silent and U0140 or valve fault report"
  else valid response
    SWC->>ECM: "Debounced health and position report"
  end
  TST->>SWC: "UDS 0x22 DID 0xF4A1 or 0x31 RID 0x0401"
  SWC-->>TST: "Data or routine result via ZCU RR gateway"
```

### 6.4 `SWC-PT-AEX-VARCFG` — Signed Variant Binding and ZCU Heartbeat Gate

**Responsibility:** verify signed calibration/variant dataset at boot, inhibit acoustic scheduling on mismatch, supervise `ZCU-RR` heartbeat and secure diagnostic authorization boundary. **Partition:** AUTOSAR CP R24-11 QM SWC with HSM interface. **Contract:** inputs `Cfg_SignedBlob`, `Hsm_VerifyStatus`, `Zcu_Heartbeat_b`; outputs `Aex_CfgValid_b`, `Aex_AcousticEnable_b`, `Aex_ZcuAlive_b`.

```mermaid
flowchart LR
  BLOB["Signed variant blob"] --> HSM["HSM signature and anti rollback"]
  HSM --> MATCH["ECM PCM calibration hash match"]
  MATCH --> CFG["Aex_CfgValid_b"]
  HB["ZCU RR heartbeat"] --> ALIVE["Supervision gate"]
  CFG --> AC["Aex_AcousticEnable_b"]
  ALIVE --> GATE["Enable AEX position control"]
```

```mermaid
flowchart TD
  BOOT["VarGate_Run at boot and 100 ms"] --> SIG["HSM signature and anti rollback ok"]
  SIG -->|no| SAFE["Aex_CfgValid_b false and passive open"]
  SIG -->|yes| HASH["ECM calibration hash match"]
  HASH -->|no| ACOFF["Disable acoustic mode keep thermal path"]
  HASH -->|yes| ACON["Enable acoustic mode per variant"]
  BOOT --> HB["ZCU heartbeat alive"]
  HB -->|no| SAFE
```

```mermaid
sequenceDiagram
  participant HSM as "ZCU RR HSM"
  participant SWC as "SWC PT AEX VARCFG"
  participant ECM as "ECU PT ECM or PCM"
  participant CTL as "SWC PT AEX FLAPCTL"
  HSM->>SWC: "Signature and anti rollback result"
  ECM->>SWC: "Calibration hash and heartbeat"
  alt signature or heartbeat fail
    SWC->>CTL: "Aex_CfgValid_b false passive open"
  else valid
    SWC->>CTL: "Aex_CfgValid_b true and acoustic enable per variant"
  end
```

---

## 7. Consolidated DTC / UDS and Safe-State Map

| DTC | Condition | Detection SWC / OBD owner | Safe state | UDS service / DID / RID |
|---|---|---|---|---|
| `P0475` | Exhaust pressure control valve control circuit *(SAE J2012)* | `SWC-PT-AEX-LINDIAG` / `ECU-PT-ECM` | Passive-open, motor off | `0x19`, `0x22` DID `0xF4A1` |
| `P0478` | Exhaust pressure control valve high / stuck closed *(SAE J2012)* | `SWC-PT-AEX-FLAPCTL` / `ECU-PT-ECM` | Passive-open, thermal inhibit latch | `0x19`, freeze frame |
| `P0471` | Exhaust pressure sensor range/performance *(SAE J2012)* | `SWC-PT-AEX-THERMINH` / `ECU-PT-ECM` | Inhibit asserted, passive-open | `0x19`, `0x22` |
| `P1A41` | Flap end-stop learn failure *(illustrative manufacturer-specific)* | `SWC-PT-AEX-FLAPCTL` | Passive-open, re-learn blocked | `0x31` RID `0x0401` in `SERVICE` |
| `U0100` | Lost communication with `ECU-PT-ECM`/`PCM` | `SWC-PT-AEX-VARCFG` | Fail-silent passive-open | `0x19`, `0x27` |
| `U0140` | Lost communication with `ZCU-RR` LIN master / body gateway *(illustrative allocation)* | `SWC-PT-AEX-LINDIAG` | Passive-open, fail-silent LIN | `0x19`, `0x29` |
| `P1A42` | Exhaust radiant overtemperature near zone controller *(illustrative)* | `SWC-PT-AEX-THERMINH` | Derate then passive-open | `0x19`, `0x22` |

---

## 8. Reality Cross-Check

- **2026 baseline and calibration guardrail (peer verification):** R24-11 public PDFs remain the cited interface specification baseline, while [AUTOSAR R26-11](https://www.autosar.org/news-events/detail/autosar-release-r26-11-now-available) (published 2026-12-01) is the current release; final R26-11 toolchain qualification is *(assumption)*. Every unmarked task-cycle, timing, threshold or calibration number in this dossier is *(illustrative)* / *(assumption)* pending OEM HARA/TARA, FMEDA/DFA and type-approval calibration; vehicle-level handoff failure points are catalogued in [vehicle-level-failure-point-audit.md](../audits/vehicle-level-failure-point-audit.md).

- **E2E profile payload budget (`G-09` alignment):** per [AUTOSAR E2E Protocol Specification](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), Profile 4 carries a **12-byte header** (16-bit length, 16-bit counter, 32-bit CRC `0xF4ACFB13`, 32-bit explicit Data ID), so a 64-byte CAN FD PDU leaves at most 52 bytes of user data before SecOC MAC/freshness and never fits an 8-byte Classic CAN or LIN frame; Profile 11 carries **2 bytes** (8-bit CRC-8-SAE J1850 plus 4-bit counter and 4-bit Data ID nibble in NIBBLE/BOTH mode), leaving 6 user bytes in an 8-byte frame; Profile 5 carries **3 bytes** (16-bit CRC `0x1021`, 8-bit counter, implicit 16-bit Data ID), leaving 5 user bytes in an 8-byte frame. Profile selection by PDU length is therefore mandatory; E2E is detection-only and requires consumer-side `MaxDeltaCounter` and timeout supervision (`VLP-012`).
- **UN R180 Annex 5 ownership (`VLP-023` handoff):** UN R180 Annex 5 EEEDWS vehicle-user warnings and inducement ([Supplement 1 ECE/TRANS/WP.29/2026/157](https://unece.org/sites/default/files/2026-06/ECE-TRANS-WP.29-2026-157e.pdf)) are owned by `ECU-PT-ECM`/`PCM`; `ECU-PT-AEX` supplies only exhaust-protection actuator status and thermal-inhibit evidence.

1. **OBD/MIL legal ownership (`G-03`).** UN R154 [2026/1130] §5.10 ([S-23]) and UN R83 §4.10 ([S-24]) require the homologated emissions system to detect deterioration over vehicle life and expose in-use performance data without encryption; UN R180 §7.8 ([S-25]) adds OBM status and time-resolved signals at the standard OBD port. Therefore `ZCU-RR`-hosted `ECU-PT-AEX` may drive the LIN actuator and aggregate faults, but **cannot** own MIL logic, IUPR counters or authoritative OBD DTC storage. SAE J2012:202509 ([S-26]) and ISO 15031-6 ([S-27]) provide standardised `P0475`/`P0478`/`P0471` wording, whereas `P1A4x` codes are manufacturer-specific *(illustrative)*.
2. **No ASIL-D propulsion loop on a zone controller (`G-02`, `REQ-PT-SAF-007`).** The D1 domain explicitly forbids delegating torque or contactor authority to `ZCU-FR/RL/RR`. `ECU-PT-AEX` is limited to a mechanically passive-safe exhaust actuator with `QM`/`ASIL-A` *(illustrative pending OEM HARA)*; ISO 26262-3 [S-01] assigns ASIL to safety goals, not to catalogued products.
3. **Placement and standby reality (`G-14`).** SBC standby of 60–140 µA and ~100 µA ECU buck targets ([S-32][S-33][S-48]) replace the catalogue's higher illustrative quiescent figures; `REQ-PT-AEX-ENV-003` uses the sourced class. Zonal CPU/thermal interference tests (web-evidence checklist item 8) must prove the 300 ms *(illustrative)* safe state under `ZCU-RR` load.
4. **Standards and E2E/SecOC caveat.** AUTOSAR R24-11 [S-17][S-46] states that E2E Library use alone is insufficient without network-specific error-detection demonstration, and E2E CRC must differ from the CAN FD link CRC (17-bit/21-bit per [S-44]). SecOC [S-18] is optional and PDU-scoped; `REQ-PT-AEX-SEC-003` binds it to inhibit frames in `VAR-PSUV-001`. ISO 14229-1:2026 distinguishes SecurityAccess `0x27` from Authentication `0x29`; both are used at the diagnostic boundary. UN R10 / ISO 7637-2 immunity ([S-50]) is cited separately from ISO 16750-1/-2, which excludes EMC.
5. **Open calibration ledger.** `Aex_LinTimeout_ms` *(illustrative 50 ms)*, `Aex_ThermalInhibit_degC`, `Aex_BackPress_kPa`, `Aex_StallCurrent_A`, `Aex_PosTolerance_pct`, `Aex_SlewRate_pct_per_s`, `Aex_Hysteresis_degC` and `Aex_AcousticMapId` require OEM exhaust and emissions calibration sign-off; `VAR-CEV-001` suppression and `VAR-PSUV-001` dual-flap geometry require variant dataset confirmation. No production claim is made for `ECU-PT-AEX` on an EV derivative.

---

## 9. References

All sources accessed **2026-12-26**:

1. ISO 26262-3:2018, Road vehicles — Functional safety — Part 3: Concept phase — https://www.iso.org/standard/68385.html (accessed 2026-12-26)
2. ISO 26262-6:2018, Product development at the software level — https://www.iso.org/standard/68388.html (accessed 2026-12-26)
3. ISO 26262-9:2018, ASIL-oriented and safety-oriented analyses — https://www.iso.org/standard/68391.html (accessed 2026-12-26)
4. ISO 21448:2022, Road vehicles — Safety of the intended functionality — https://www.iso.org/standard/77490.html (accessed 2026-12-26)
5. UNECE UN Regulation No. 154 [2026/1130], criteria emissions, WLTP and OBD, §5.10 — https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202601130 (accessed 2026-12-26)
6. UNECE UN Regulation No. 83, §4.10 and Annex 11 (OBD, IUPR) — https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf (accessed 2026-12-26)
7. UNECE proposal for UN Regulation No. 180 on OBM, EVP and in-vehicle environmental data (ECE/TRANS/WP.29/2026/37) — https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.29-2026-37e.pdf (accessed 2026-12-26)
8. SAE J2012_202509, Diagnostic Trouble Code Definitions — https://www.sae.org/standards/j2012_202509-diagnostic-trouble-code-definitions (accessed 2026-12-26)
9. ISO 15031-6:2015, Road vehicles — Communication between vehicle and external equipment for emissions-related diagnostics — Part 6: Diagnostic trouble code definitions — https://www.iso.org/standard/66369.html (accessed 2026-12-26)
10. ISO 14229-1:2026, Unified diagnostic services (UDS) — Part 1: Application layer — https://www.iso.org/standard/87962.html (accessed 2026-12-26)
11. ISO 13400, Road vehicles — Diagnostic communication over Internet Protocol (DoIP) — https://www.iso.org/standard/77404.html (accessed 2026-12-26)
12. AUTOSAR FO R24-11, E2E Protocol Specification — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf (accessed 2026-12-26)
13. AUTOSAR CP R24-11, Specification of SW-C End-to-End Communication Protection Library — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf (accessed 2026-12-26)
14. AUTOSAR CP R24-11, Specification of Secure Onboard Communication — https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf (accessed 2026-12-26)
15. AUTOSAR FO R24-11, Technical Report on AUTOSAR Features (FO_TR_FEAT_00105 Powertrain on Classic Platform) — https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_TR_Features.pdf (accessed 2026-12-26)
16. CAN in Automation (CiA), CAN FD: the basic idea — http://can-cia.org/can-knowledge/can-fd-the-basic-idea (accessed 2026-12-26)
17. UNECE UN Regulation No. 10, 07 series amendment 4 — https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf (accessed 2026-12-26)
18. ISO 16750-1:2023 and ISO 16750-2:2023, Environmental conditions and testing for electrical and electronic equipment — https://www.iso.org/standard/77578.html and https://www.iso.org/standard/76119.html (accessed 2026-12-26)
19. ISO/SAE 21434:2021, Road vehicles — Cybersecurity engineering — https://www.iso.org/standard/70918.html (accessed 2026-12-26)
20. UNECE UN Regulation No. 156 (01 series, software updates and SUMS) — https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf (accessed 2026-12-26)
21. VDA QMC, Automotive SPICE Process Assessment / Reference Model Version 4.1 — https://vda-qmc.de/wp-content/uploads/2026/09/Automotive-SPICE-PAM-v41.pdf (accessed 2026-12-26)
22. [D1 web-evidence corpus](../web-evidence/01-powertrain-propulsion.md) `[S-23]`..`[S-27]`, `[S-32]`..`[S-33]`, `[S-44]`..`[S-48]` (accessed 2026-12-26)

