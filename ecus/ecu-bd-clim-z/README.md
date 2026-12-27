# ECU-BD-CLIM-Z ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-clim-z.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-clim-z.md).

# ECU-BD-CLIM-Z — Multi-Zone Climate Control ECU: Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-BD-CLIM-Z` · **Canonical name:** Multi-Zone Climate Control ECU · **Domain:** D4 Body, Comfort & Lighting (`ECU-BD-*`)  
**Level chain:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Input provenance:** `WEB-B` (canonical catalogue row) · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Parent:** [book/01d-domain-ecu-vmodel/README.md](../README.md)  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md)

**Conformance intent.** This dossier derives one canonical logical ECU function from the 153-ID catalogue into use cases, all 8 mandatory requirement types, an ASPICE/ISO 26262 V-Model chain with paired test plans, four AUTOSAR Classic software components and their module/coding contracts, DTC/UDS behaviour, and a standards-based reality cross-check. All ASIL, FTTI, cycle times, currents, powers, thresholds, DTC hex values and DID/RID numbers are *(illustrative)* or *(assumption)* unless explicitly tied to a numbered reference in `## References`. Local-only tooling (`specify`, `spec-kit-v-model`, `.opencode/`, `.specify/`, `Task.md`, agent playbook) is referenced only as plain code, never as a link.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-BD-CLIM-Z` is the **multi-zone cabin climate control function**: it arbitrates driver, passenger and rear setpoints, distributes air through LIN blend/flap actuators, commands front and rear blower power stages, and guarantees windscreen defrost and demist capability under faults. It is a **logical ECU function hosted in `ZCU-FL`** with a G3 client interface to `HPC-CENTRAL` for HMI/route preconditioning; air-handling power electronics and rear blower feed may persist at edge modules fed by `ZCU-RL`/`ZCU-RR` *[Ref 3, Ref 13]*. The safety-relevant part is **defrost/defog visibility** (ASIL B *illustrative*), not comfort temperature tracking.

| Property | Value | Basis |
|---|---|---|
| Catalogue row | `ECU-BD-CLIM-Z`, Multi-Zone Climate Control ECU, `WEB-B`, `ZCU-FL`, `S32K3`, `LIN, CAN FD, SOME/IP`, `ASIL-B`, `ZCU` | [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; [D4 domain](../domains/04-body-comfort-lighting.md) §6 |
| Host / SoC class | `ZCU-FL` zonal MCU; catalogue `S32K3`-class MCU plus 5–8 LIN flap actuators and front/rear LIN blower modules *(illustrative selection)* | Catalogue SoC class *(illustrative)* |
| Stack | AUTOSAR Classic Platform R24-11: RTE/VFB, Com/PduR/CanIf/LinIf, SOME/IP client gateway, E2E Profile 2, SecOC on defrost override, Dem/FiM/Dcm/NvM/WdgM, UDS + UDSonLIN *[Ref 4, Ref 5, Ref 6, Ref 7]* | Standard-based |
| Safety target | ASIL B *(illustrative pending OEM HARA)* restricted to **defrost/demist visibility**; comfort temperature control is QM; safe state = defrost flap position plus maximum available blower with recirculation OFF when defrost command is valid, or all air-handling actuators held if power/actuator fault prevents safe position | [Ref 8], web-evidence G-08 |
| Power envelope | 12 V nominal, ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start, -14 V / 60 s reverse polarity *[Ref 9]*; front + rear blower peak 420 W *(illustrative)*; parked quiescent target <100 µA per 12 V ECU *(sourced target)* with blower controller standby <10 µA *[Ref 10]* | [Ref 9, Ref 10], rest *(illustrative)* |
| Thermal envelope | Flap actuator and blower-module ambient -40 to 85 degC; blower MOSFET junction derate from 105 degC and cut at 125 degC *(illustrative)* | *(illustrative)* |
| Timing envelope | LIN 19.2–20 kbit/s *(illustrative)* with 20–50 ms flap/blower slots, 150 ms frame timeout; flap full travel 2–5 s *(sourced representative range)*; defrost command-to-airflow response <=2 s *(assumption)*; setpoint tracking 0.1 K, disturbance rejection 0.3 K *(research-controller reference target)* *[Ref 13]* | [Ref 13], rest *(illustrative)* / *(assumption)* |

### 1.1 Placement gate decision G1–G5

| Gate | Canonical decision rule | Application to `ECU-BD-CLIM-Z` |
|---|---|---|
| **G1** | ASIL-D / FTTI under 20 ms / direct fail-safe actuator loop → `EDGE-LOCAL` or `SAFETY-ISLAND` | **Not primary.** Defrost FTTI is seconds-scale *(assumption)*, permitting `ZCU-FL` hosting; hardware recirculation-flap default spring and blower eFuse provide a local safe path. |
| **G2** | Regional I/O, power distribution, local actuation, high channel count → `ZCU-<POS>` | **Governing gate.** Front/rear LIN flap master, blower eFuse groups, CAN FD zone access and cabin sensor fusion reside in `ZCU-FL`. |
| **G3** | Fusion, optimisation, graphics, OTA orchestration → `HPC-*` | **Client only.** Cabin HMI, navigation preconditioning and signed OTA campaigns run on `HPC-CENTRAL`; defrost override can originate from `ECU-BD-RLS` / `ECU-BD-BCM` via the zone path. |
| **G4** | Redundancy, portability, failover → `SHARED` | **Active.** `ECU-BD-HVAC` air-handling module and `ZCU-RL`/`ZCU-RR` rear blower feed mirror defrost state; loss of `ZCU-FL` heartbeat commands rear blower to defrost-default via peer path *(assumption)*. |
| **G5** | Certified supplier black box → retain `EDGE-LOCAL` | **Not used** for functional partitioning. LIN blower and flap modules are intelligent actuators with documented HSI and hardware default position. |

**Gate path:** `G2` primary + `G3` client + `G4` peer defrost failover; matches canonical `G2 + G3 client` in [D4 domain](../domains/04-body-comfort-lighting.md) §6 with G08 topology correction.

### 1.2 Variant applicability

| Variant | Applicability of `ECU-BD-CLIM-Z` | Configuration delta *(assumption)* |
|---|---|---|
| `VAR-CEV-001` | Single-zone driver climate + defrost; rear air distribution disabled | 5 LIN flap nodes, front blower only; rear bridge coded off; heat-pump setpoint limits |
| `VAR-PSUV-001` | Three-zone driver/passenger/rear, 5–8 LIN flap nodes, rear LIN blower, automatic demist | 8 LIN flap nodes, rear blower eFuse group, humidity and rain/light sensor inputs |
| `VAR-CVAN-001` | Reinforced front blower and recirculation duty, rear ventilation only | 24 V blower and eFuse trip curve, 6 LIN flap nodes, defrost priority unchanged |

Variant coding is authenticated NVM with CRC and monotonic version; invalid CRC defaults to defrost-capable single-zone mode with recirculation OFF (`REQ-CLIMZ-CF-001`).

---

## 2. Use-Case Catalogue (`UC-CLIMZ-*`)

ASIL, budgets, counts and currents are *(illustrative)* unless a reference is given. Trace anchors use canonical D4 IDs.

| ID | Use case | Trigger / preconditions | Lead actors | Safety / ASIL *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-CLIMZ-01` | Three-zone setpoint regulation and air distribution | Cabin HMI setpoints; KL15 RUN | `HPC-CENTRAL`, `ZCU-FL`, `ECU-BD-CLIM-Z`, LIN flap nodes | QM | Closed-loop temperature tracking 0.1 K target, 0.3 K disturbance rejection *(sourced research-controller reference)*; flap full travel 2–5 s *[Ref 13]* | `REQ-BD-HVAC`, [Ref 13] |
| `UC-CLIMZ-02` | Windscreen defrost and demist override | Defrost switch, humidity/fog or low ambient from `ECU-BD-RLS`, remote preconditioning | `ECU-BD-BCM`, `ECU-BD-RLS`, `ECU-BD-CLIM-Z` | ASIL B (visibility) | Recirculation OFF, defrost flap commanded, blower to maximum available within <=2 s *(assumption)*; defrost priority over all zone comfort requests | `REQ-BD-DEFROST`, `REQ-BODY-SYS-029` |
| `UC-CLIMZ-03` | Rear-zone LIN bridge and blower feed | Rear setpoint or rear defog request | `ZCU-RL/RR`, `ECU-BD-CLIM-Z`, rear blower module | QM / ASIL B on rear defog path | Rear flap and blower commands relayed via ZCU gateway; rear LIN timeout isolates rear zone while front defrost remains available | `REQ-BD-AIR-DIST`, [Ref 13] |
| `UC-CLIMZ-04` | Blend-door stall, blower overcurrent and crank shed | Flap obstruction, blower short, ISO 16750-2 crank dip | `ECU-EN-EFUSE`, `ECU-EN-PWR`, `ECU-BD-CLIM-Z` | ASIL B availability / QM comfort | Stall reversal or limp to defrost flap position, eFuse latch-off, DTC snapshot; crank shed of rear blower before front defrost | `REQ-BD-DI-003`, [Ref 9] |
| `UC-CLIMZ-05` | Diagnostics, EOL flap learn and signed rollback | Authorised tester via DoIP/UDS; signed OTA campaign | `ECU-SY-DCM`, `ECU-SY-OTA`, `ZCU-FL` | QM / security-critical | `0x27`/`0x29` gated `0x2E` coding and `0x31` flap end-stop / blower learn; UDSonLIN `0x3C`/`0x3D`; RXSWIN verified on rollback | `REQ-BD-DI-004`, `REQ-BD-SE-003` |

---

## 3. Mandatory Requirement Types (8 types, 24 rows)

Every row uses the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical D4 ID. Unsourced numeric values are *(illustrative)* / *(assumption)*; sourced values cite `[Ref n]`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CLIMZ-FN-001` | SYS.2 | On valid zone setpoints the ECU shall compute per-zone target temperatures and air-distribution setpoints and arbitrate them against the defrost override with unconditional safety priority. | Maintain comfort without compromising visibility | ASIL B defrost / QM comfort / P0 | `REQ-BD-HVAC`, `REQ-BD-DEFROST` | Climate chamber HIL plus defrost priority test | `UC-CLIMZ-01`, `UC-CLIMZ-02` |
| `REQ-CLIMZ-FN-002` | SWE.1 | The ECU shall drive 5–8 LIN flap actuators and front/rear blower power stages with closed-loop position feedback, stall detection and recirculation-flap hardware default to fresh-air/defrost on power loss. | Achieve air distribution with deterministic safe position | ASIL B defrost / QM comfort / P0 | `REQ-BD-AIR-DIST`, [Ref 13] | Flap bench plus power-loss safe-position test | `UC-CLIMZ-01`, `UC-CLIMZ-03`, `UC-CLIMZ-04` |
| `REQ-CLIMZ-FN-003` | SWE.1 | The ECU shall publish `DefrostActive`, `ClimateZoneStatus`, `BlowerFaultBitmap` and `ShedAck` to `ECU-BD-BCM` and `HPC-CENTRAL`, and shall never command exterior lighting or restraint functions. | Closed-loop status with strict interface boundary | QM / ASIL B reporting interface / P1 | `REQ-BD-HVAC`, `REQ-BD-IF-002` | Gateway SiL plus interface audit | `UC-CLIMZ-02`, `UC-CLIMZ-03` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CLIMZ-PT-001` | SYS.2 | Flap LIN bus shall operate at 19.2–20 kbit/s *(illustrative)* with 20–50 ms command slots, 150 ms frame timeout and 2–5 s full flap travel *[Ref 13]*; setpoint tracking 0.1 K and disturbance rejection 0.3 K are research-controller reference targets *(not a regulatory limit)*. | Deterministic air distribution and comfort quality | QM / P2 | `REQ-BD-IF-003`, [Ref 13] | Bus timing trace plus flap travel bench | `UC-CLIMZ-01` |
| `REQ-CLIMZ-PT-002` | SYS.2 | On a valid defrost request the ECU shall command recirculation OFF and maximum available blower airflow within <=2 s *(assumption)*, with FTTI for visibility loss to be set by OEM HARA. | Bound windscreen fogging exposure | ASIL B *(illustrative)* / P0 | `REQ-BD-DEFROST`, `REQ-BODY-SYS-029` | Defrost step-response chamber test | `UC-CLIMZ-02` |
| `REQ-CLIMZ-PT-003` | SWE.3 | Parked quiescent current of the `ECU-BD-CLIM-Z` path shall target <100 µA per 12 V ECU *(sourced target)* with blower controller standby <10 µA, verified by LV 124 E-19 after 2 h soak. | Prevent battery drain during stand time | QM / P0 | `REQ-BD-PT-004`, [Ref 10] | Sleep-current bench after 2 h soak | `UC-CLIMZ-04` |

### 3.3 Safety requirements (ISO 26262 — defrost visibility)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CLIMZ-SF-001` | SYS.1 | Safety Goal: preserve windscreen defrost and demist capability under single-point faults in the multi-zone climate path, reaching fresh-air defrost airflow within the OEM FTTI *(illustrative pending HARA)*. | HARA-derived visibility goal | ASIL B *(illustrative)* / P0 | `REQ-BD-SF-001`, `REQ-BD-DEFROST`, [Ref 8] | HARA, FTA, FMEDA, DFA with power/load-shed path | `UC-CLIMZ-02`, `UC-CLIMZ-04` |
| `REQ-CLIMZ-SF-002` | SYS.2 | TSR: any defrost request E2E failure, flap stall in non-defrost position, recirculation flap fault, blower eFuse trip or LIN timeout shall command fresh-air/defrost default, inhibit recirculation and report a Dem event; if blower power is lost, the fault shall be reported to the driver interface. | Deterministic safe-state transition for visibility | ASIL B *(illustrative)* / P0 | `REQ-BD-SF-002`, [Ref 8] | Stall, eFuse and bus fault injection | `UC-CLIMZ-02`, `UC-CLIMZ-04` |
| `REQ-CLIMZ-SF-003` | SWE.1 | SSR: defrost enable and recirculation inhibit shall use dual-inverted storage with independent compare, E2E state-machine gating and Dem reporting; ASIL B defrost runnables shall be temporally and spatially partitioned from QM comfort and SOME-IP HMI runnables for FFI. | Independence and FFI per ISO 26262 Part 6 | ASIL B *(illustrative)* / P0 | `REQ-BD-SF-003`, [Ref 5, Ref 14] | Unit fault injection plus OS timing-partition test | `UC-CLIMZ-02`, `UC-CLIMZ-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CLIMZ-SE-001` | SYS.2 | `DefrostReq`, `ClimateSetpoint` and `AirDistCmd` CAN FD I-PDUs and SOME/IP service offers shall carry E2E Profile 2 CRC, counter and Data-ID with SecOC MAC on defrost override; invalid MAC or replay shall be rejected without altering airflow. | Prevent forged defrost-off or blower command | Security-critical / P0 | `REQ-BD-SE-002`, `REQ-BODY-SYS-021`, [Ref 6] | SecOC MAC corruption and SOME/IP-SD fuzz HIL | `UC-CLIMZ-02` |
| `REQ-CLIMZ-SE-002` | SWE.1 | `0x2E` writes to flap end-stop offsets, blower curves and zone calibration plus `0x31` EOL routines shall require `0x27` SecurityAccess or `0x29` Authentication first; keys and anti-rollback counters reside in HSM-backed storage. | Align with UDS access control and UN R156 SUMS | Security-critical / P1 | `REQ-BD-SE-003`, `REQ-BODY-SYS-028`, [Ref 7, Ref 15] | Negative-response and rollback test | `UC-CLIMZ-05` |
| `REQ-CLIMZ-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation and LIN NAD spoofing, and forward security events to `ECU-SY-SEC`; OTA rollback shall verify per-approval RXSWIN and preserve defrost calibration. | Bound diagnostic, service and update attack surface | Security-critical / P1 | `REQ-BD-SE-004`, [Ref 15] | Fuzz test on DoIP, SOME/IP-SD and LIN NAD plus rollback trial | `UC-CLIMZ-05` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CLIMZ-DI-001` | SYS.2 | The ECU shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*, and UDSonLIN `0x3C`/`0x3D` with N_As 1000 ms *(standard)* routed via the ZCU flap-master gateway. | Common EOL and service diagnostic baseline | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002`, [Ref 7, Ref 16] | UDS conformance and UDSonLIN multi-frame test | `UC-CLIMZ-05` |
| `REQ-CLIMZ-DI-002` | SWE.1 | On flap stall, blower short, sensor plausibility or LIN timeout the ECU shall store a DTC with snapshot of battery voltage, blower current, flap Hall position, cabin/rear temperatures and last valid `DefrostReq` *(illustrative)*. | Field root cause and visibility-fault evidence | ASIL B defrost / QM comfort / P1 | `REQ-BD-DI-003`, [Ref 7] | Fault injection plus DTC snapshot check | `UC-CLIMZ-04` |
| `REQ-CLIMZ-DI-003` | SWE.3 | `0x31` RoutineControl shall cover flap end-stop learn, blower current calibration, recirculation-fail-safe check and cabin sensor plausibility learn, storing pass/fail plus CRC in NVM; actuator routines are inhibited when vehicle speed exceeds 5 km/h *(illustrative)*. | Traceable EOL calibration with road-safety interlock | ASIL B defrost / P1 | `REQ-BD-DI-004`, [Ref 7] | EOL HIL plus speed-inhibit test | `UC-CLIMZ-05` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CLIMZ-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` *(assumption)* and set flap node count, rear-zone availability and blower power limits; invalid CRC defaults to defrost-capable single-zone mode with recirculation OFF. | One binary family across variants | QM / ASIL B defrost / P1 | `REQ-BD-CF-001`, `REQ-BODY-SYS-028` | Variant matrix HIL plus NVM CRC corruption | `UC-CLIMZ-05` |
| `REQ-CLIMZ-CF-002` | SWE.2 | Market coding shall select 12 V or 24 V blower eFuse curves and front/rear flap master ownership without modifying safety mechanism source code; LIN NADs and LDF schedules shall be variant-generated. | Regulatory and power policy by data, not forks | ASIL B defrost / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-003`, [Ref 13] | Market-variant bench plus LDF check | `UC-CLIMZ-03`, `UC-CLIMZ-04` |
| `REQ-CLIMZ-CF-003` | SWE.3 | Flap end-stop offsets, blower derate curve, humidity/demist threshold and setpoint tracking gains shall be CRC-protected calibration sets with independent default-to-defrost values on invalid NVM. | Deterministic behaviour under corrupt calibration | ASIL B defrost / P1 | `REQ-BD-CF-004`, `REQ-BD-EN-003` | Calibration-corruption fault injection | `UC-CLIMZ-02`, `UC-CLIMZ-04` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CLIMZ-IF-001` | SYS.2 | `ClimateSetpoint`, `AirDistCmd`, `DefrostReq`, `AmbientLux`, `RainIntensity` and `ShedCommand` shall arrive over CAN FD via `ZCU-FL` with little-endian byte order and E2E Profile 2 CRC, counter and Data-ID; SOME/IP climate service is gateway-mediated to QM HMI clients only *(illustrative)*. | Protected deterministic zone command transport | ASIL B defrost / QM comfort / P1 | `REQ-BD-IF-001`, `REQ-BD-SE-002`, [Ref 4, Ref 6] | Bus/SOME-IP trace plus E2E/SecOC fault injection | `UC-CLIMZ-01`, `UC-CLIMZ-02` |
| `REQ-CLIMZ-IF-002` | SWE.2 | Local LIN 2.2A / ISO 17987 channel to 5–8 flap nodes and front/rear blower modules shall use 19.2–20 kbit/s *(illustrative)*, 8-byte frames with enhanced checksum plus payload counter, unique NADs and UDSonLIN `0x3C`/`0x3D`; diagnostic frames use classic checksum *[Ref 2, Ref 3, Ref 16]*. | Low-cost deterministic air-handling bus | ASIL B defrost / QM comfort / P2 | `REQ-BD-IF-003`, [Ref 16] | LIN schedule timing and checksum injection | `UC-CLIMZ-01`, `UC-CLIMZ-05` |
| `REQ-CLIMZ-IF-003` | SWE.1 | The ECU shall publish `DefrostActive`, `ClimateZoneStatus`, `BlowerFaultBitmap` and `ShedAck` to `ECU-BD-BCM`, `ECU-BD-HVAC` and `HPC-CENTRAL` over E2E CAN FD / SOME-IP gateway with a 100 ms *(illustrative)* heartbeat; heartbeat loss shall not disable local defrost. | Closed-loop status without stale-command hazards | ASIL B defrost / P1 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Gateway SiL heartbeat-loss test | `UC-CLIMZ-02`, `UC-CLIMZ-03` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-CLIMZ-EN-001` | HWE | Zone and blower/flap electronics shall survive ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start and -14 V / 60 s reverse polarity; LV 124 Part I E-01..E-23 and CISPR 25 / ISO 11452 / UN R10 EMC qualification apply separately. | 12 V vehicle electrical and EMC stress survival | QM / ASIL B availability / P0 | `REQ-BD-EN-001`, `REQ-BD-EN-002`, [Ref 9] | ISO 16750-2 bench plus EMC chamber | `UC-CLIMZ-04` |
| `REQ-CLIMZ-EN-002` | HWE | Blower smart eFuse with I2t wire protection and analog current sense shall isolate motor short without disturbing defrost-capable front blower group; flap actuator stall detection + cut-off shall be bounded *(threshold illustrative)*; hardware recirculation-flap spring returns to fresh air on power loss. | Prevent harness fire and fresh-air loss | ASIL B defrost / P1 | `REQ-BD-EN-003`, `REQ-BD-SF-004`, [Ref 10, Ref 17] | Short-circuit bench and power-loss flap test | `UC-CLIMZ-04` |
| `REQ-CLIMZ-EN-003` | SYS.2 | During cold-crank dip the zone shall shed rear blower and rear flaps first, then comfort blower stage while preserving front defrost airflow; parked state shall meet <100 µA per 12 V ECU *(sourced target)* with blower standby <10 µA *[Ref 10]*. | Preserve start capability, visibility and stand-time battery | ASIL B availability / QM / P0 | `REQ-BD-EN-004`, `REQ-BD-PT-004`, [Ref 9, Ref 10] | Crank-profile HIL plus LV 124 E-19 sleep measurement | `UC-CLIMZ-04` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Development chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | ID | Work product / design statement | Paired test artifact | Verification focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-CLIMZ-001` | Multi-zone comfort, air distribution and windscreen defrost/demist intent across variants | `ATP-CLIMZ-001` (Acceptance Test Plan) | Climate chamber acceptance, defrost priority, variant coverage | `REQ-BD-HVAC`, `REQ-BD-DEFROST`, [Ref 13] | **Status**: Approved |
| `SYS.1` | `SYS1-CLIMZ-001` | Vehicle safety goal: preserve defrost/demist visibility under single-point faults, ASIL B *(illustrative)* | `ATP-CLIMZ-002` (Safety Acceptance Plan) | HARA, FTA, FMEDA, DFA with load-shed and power domain | `REQ-CLIMZ-SF-001`, [Ref 8] | **Status**: Approved |
| `SYS.2` | `SYS2-CLIMZ-001` | Allocation to `ZCU-FL`, rear-zone ZCU bridge, LIN flap master, eFuse groups and TSR | `STP-CLIMZ-001` (System Integration Test Plan) | Bus fault injection, peer defrost failover, timing budget | `REQ-CLIMZ-SF-002`, `REQ-CLIMZ-PT-002` | **Status**: Approved |
| `HWE` | `HWE-CLIMZ-001` | Blend/flap stepper motors, blower power stage, eFuse, LIN transceivers, cabin/rear sensors | `STP-CLIMZ-002` (Hardware Integration Test Plan) | ISO 16750-2, stall cut-off, I2t trip, LV 124 E-19 | `REQ-CLIMZ-EN-001`, `REQ-CLIMZ-EN-002` | **Status**: Approved |
| `SWE.1` | `SWE1-CLIMZ-001` | Software requirements and SSR: defrost priority, dual-inverted enable, recirculation inhibit, FFI | `ITP-CLIMZ-001` (SW Requirements Verification / Integration Plan) | Requirements review, E2E gating, FFI | `REQ-CLIMZ-FN-001`, `REQ-CLIMZ-SF-003`, [Ref 5] | **Status**: Approved |
| `SWE.2` | `SWE2-CLIMZ-001` | AUTOSAR CP SWC partition, RTE/VFB ports, OS tasks, LIN schedule and SOME-IP gateway | `ITP-CLIMZ-002` (Software Integration Test Plan) | Timing partition test, RTE integration, bus trace | `REQ-CLIMZ-IF-001`, `REQ-CLIMZ-IF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-CLIMZ-001` | Module detailed design: runnables, state machines, stall debounce, return codes, limp defrost | `UTP-CLIMZ-001` (Unit Test Plan) | Branch/MC/DC coverage, fault injection, boundary values | `REQ-CLIMZ-PT-003`, `REQ-CLIMZ-DI-003` | **Status**: Approved |
| `SWE.4` | `SWE4-CLIMZ-001` | MISRA C:2025 / CERT C constructs: static allocation, bounded loops, dual-inverted enable, E2E guard before actuation | `UTP-CLIMZ-002` (Unit Verification Report) | Static analysis, compiler checks, unit fault injection | `REQ-CLIMZ-SF-003`, [Ref 5] | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

Plain-code tool references only: `specify`, `spec-kit-v-model` v0.7.2, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `Implements`-directive guard.

| Artifact ID | Content | Gate / bidirectional link | Verification | Status |
|---|---|---|---|---|
| `HAZ-CLIMZ-001` | HARA, FTA, FMEDA and DFA for defrost loss, recirculation latch, blower eFuse and shared crank-shed causes | Feeds `SYS1-CLIMZ-001` Goal and `SYS2-CLIMZ-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `SYS-CLIMZ-001` | System requirements and technical safety concept for `ECU-BD-CLIM-Z` | Traces `DOM-CLIMZ-001` → `HWE-CLIMZ-001` / `SWE1-CLIMZ-001` | System review plus `STP-CLIMZ-001` | **Status**: Approved |
| `ARCH-CLIMZ-001` | AUTOSAR CP SWC architecture and HSI | Realises `SWE2-CLIMZ-001`; `**Implements**: REQ-CLIMZ-IF-001, REQ-CLIMZ-IF-002` | `ITP-CLIMZ-002` | **Status**: Approved |
| `MOD-CLIMZ-001`..`004` | Module design per SWC in Section 6 | Realises `SWE3-CLIMZ-001`; `**Implements**: REQ-CLIMZ-FN-001..003, REQ-CLIMZ-DI-002..003` | `UTP-CLIMZ-001` | **Status**: Approved |
| `TRACE-CLIMZ-001` | Bidirectional traceability matrix DOM ↔ SYS.1 ↔ SYS.2 ↔ HWE ↔ SWE.1..SWE.4 | Covers all 24 requirement rows and all 8 paired test plans | Coverage check at every gate | **Status**: Approved |

### 4.3 Functional / safety / non-functional chain summary

| Chain | Level progression | Verification anchor |
|---|---|---|
| Functional / algorithmic | `SYS.1` defrost availability → `SYS.2` zone arbitration → `SWE.1` flap/blower predicates → `SWE.3` runnable state machines → `SWE.4` guarded LIN writes | `ATP-CLIMZ-001`, `ITP-CLIMZ-001`, `UTP-CLIMZ-001` |
| Safety (ISO 26262) | `SYS.1` Safety Goal ASIL B → `SYS.2` TSR and FTTI → `SWE.1` SSR dual-inverted enable → `SWE.3` stall and E2E state machine → `SWE.4` defensive guards | `ATP-CLIMZ-002`, `HAZ-CLIMZ-001`, `UTP-CLIMZ-002` |
| Non-functional / interface | `SYS.1` µA sleep and crank shed → `SYS.2` CAN FD/LIN E2E + SecOC + SOME-IP gateway → `SWE.1` 20–150 ms budgets *(illustrative)* → `SWE.3` static buffers → `SWE.4` MISRA checks | `STP-CLIMZ-001`, `ITP-CLIMZ-002` |
| Hardware and domain | `DOM` cabin climate → `SYS.1` defrost visibility → `SYS.2` `ZCU-FL` placement G2+G3 client → `HWE` flap/blower/eFuse HSI | `STP-CLIMZ-002`, [Ref 9, Ref 10, Ref 13] |

---

## 5. ECU-Level Architecture and Working Views

### Diagram 1 — Block architecture (DOM / SYS.2 / HWE)

Traces `SYS1-CLIMZ-001`, `SYS2-CLIMZ-001`, `HWE-CLIMZ-001` and `REQ-CLIMZ-IF-001`.

```mermaid
flowchart TD
  subgraph G3["G3 producers and clients"]
    CENT["HPC-CENTRAL HMI coding and OTA"]
    RLS["ECU-BD-RLS ambient lux and rain"]
    BCM["ECU-BD-BCM defrost switch and crank shed"]
    REAR["ZCU-RL and ZCU-RR rear zone bridge"]
  end
  subgraph ZFL["G2 ZCU-FL climate function"]
    CANFD["CAN FD and SOME-IP gateway E2E Profile 2"]
    RTE["AUTOSAR RTE VFB and OS scheduling"]
    SWC1["SWC-BD-ZONE-SETPOINT zone and defrost arbitration"]
    SWC2["SWC-BD-AIR-DIST flap and blower control"]
    SWC3["SWC-BD-REAR-BRIDGE rear LIN gateway"]
    SWC4["SWC-BD-DIAG faults diagnostics and sleep"]
    LIN["LIN commander flap and blower channel"]
    EFUSE["Smart eFuse front and rear blower groups"]
  end
  subgraph AHU["Air-handling edge modules"]
    FLAP["5 to 8 LIN blend and mode flap actuators"]
    BLOWF["Front blower LIN power module"]
    BLOWR["Rear blower LIN power module"]
    SENS["Cabin and rear temperature and humidity sensors"]
  end
  CENT --> CANFD
  RLS --> CANFD
  BCM --> CANFD
  REAR <--> CANFD
  CANFD --> RTE
  RTE --> SWC1
  RTE --> SWC4
  SWC1 --> SWC2
  SWC1 --> SWC3
  SWC4 --> SWC2
  SWC4 --> SWC3
  SWC2 --> LIN
  SWC3 --> LIN
  SWC2 --> EFUSE
  EFUSE --> BLOWF
  EFUSE --> BLOWR
  LIN --> FLAP
  LIN --> BLOWF
  LIN --> BLOWR
  SENS --> CANFD
  FLAP --> LIN
  BLOWF --> LIN
  BLOWR --> LIN
  SWC4 --> CANFD
```

### Diagram 2 — Power and signal path with defrost redundancy topology (HWE / G1 / G4)

Traces `REQ-CLIMZ-SF-001`, `REQ-CLIMZ-SF-002`, `REQ-CLIMZ-EN-002`.

```mermaid
flowchart LR
  KL30["KL30 battery rail"] --> EFDEF["Front defrost blower eFuse with I2t"]
  KL30 --> EFFRONT["Front comfort blower eFuse"]
  KL30 --> EFREAR["Rear blower eFuse"]
  EFDEF --> BLOWF["Front blower power stage"]
  EFFRONT --> BLOWF
  EFREAR --> BLOWR["Rear blower power stage"]
  MCU["ZCU-FL ASIL B defrost partition"] -->|"LIN DefrostCmd"| BLOWF
  MCU -->|"LIN FlapPosCmd"| FLAP["Mode and recirculation flaps"]
  FLAP --> Hall["Hall end-stop feedback"]
  Hall -->|"checksum and counter"| MCU
  BLOWF --> Cur["Blower current and thermal sense"]
  Cur --> MCU
  COMP["Hardware stall and overcurrent cut-off"] -->|"independent cut"| BLOWF
  COMP -->|"spring return fresh air"| FLAP
  PEER["G4 ZCU-RL peer defrost mirror"] <-->|"CAN FD heartbeat"| MCU
  PEER -->|"rear blower defrost fallback"| BLOWR
```

### Diagram 3 — Functional decision flow and safe-state branch (FR / ALG)

Realises `REQ-CLIMZ-FN-001`, `REQ-CLIMZ-FN-002`, `REQ-CLIMZ-SF-002`, `REQ-CLIMZ-EN-003`.

```mermaid
flowchart TD
  CMD["Receive ClimateSetpoint DefrostReq ShedCommand and sensors"] --> E2E{"E2E CRC counter Data-ID and SecOC valid"}
  E2E -->|"Invalid"| LIMP["Command fresh-air defrost default and report DTC"]
  E2E -->|"Valid"| DEF{"Defrost or demist request active"}
  DEF -->|"Yes"| MAX["Recirculation OFF defrost flap and max available blower"]
  DEF -->|"No"| SHED{"Crank shed active"}
  SHED -->|"Yes"| REAROFF["Shed rear blower while keeping front defrost capability"]
  SHED -->|"No"| THERM{"Blower current and flap Hall plausible"}
  THERM -->|"No"| STALL["Isolate fault command defrost default if achievable"]
  THERM -->|"Yes"| APPLY["Compute zone setpoints and bounded flap and blower commands"]
  APPLY --> LIN["Publish LIN frames with checksum and payload counter"]
  LIN --> FB["Read flap Hall blower current and cabin temperature"]
  FB --> CONF{"Two consecutive frames confirm commanded state"}
  CONF -->|"No"| DIAG["Report Dem DTC snapshot"]
  CONF -->|"Yes"| PUB["Publish DefrostActive ClimateZoneStatus BlowerFaultBitmap"]
  LIMP --> DIAG
  MAX --> PUB
  REAROFF --> PUB
  STALL --> DIAG
  DIAG --> PUB
```

### Diagram 4 — Interaction sequence: defrost override and flap stall fallback (SYS.2 / SWE.2)

Realises `REQ-CLIMZ-PT-002`, `REQ-CLIMZ-SE-001`, `REQ-CLIMZ-SF-002`.

```mermaid
sequenceDiagram
  participant BCM as ECU-BD-BCM defrost switch
  participant ZCU as ZCU-FL CAN FD gateway
  participant ZONE as SWC-BD-ZONE-SETPOINT
  participant AIR as SWC-BD-AIR-DIST
  participant NODE as LIN flap and blower responders
  participant DIAG as SWC-BD-DIAG
  BCM->>ZCU: DefrostReq E2E Profile 2 and SecOC MAC
  ZCU->>ZCU: Verify SecOC and route protected I-PDU
  ZCU->>ZONE: RTE defrost request with E2E status
  alt E2E valid and blower healthy
    ZONE->>AIR: Defrost priority recirculation OFF and max blower
    AIR->>NODE: LIN mode flap and blower frames with counter
    NODE-->>AIR: Hall flap position blower current and temperature
    AIR-->>ZCU: DefrostActive and ClimateZoneStatus
  else Flap stall or E2E failure or eFuse trip
    NODE-->>AIR: Stall or Response_Error
    AIR->>NODE: Fresh-air defrost default and blower stage limit
    AIR->>DIAG: Report B2216-02 or B2216-04 snapshot
    DIAG->>ZCU: Defrost degraded warning request
  end
```

### Diagram 5 — Operational state machine (SWE.3)

Realises `REQ-CLIMZ-EN-003`, `REQ-CLIMZ-SF-002`, `REQ-CLIMZ-PT-002`.

```mermaid
stateDiagram-v2
  state "PARKED_ULTRA_LOW" as PARKED
  state "INIT_AND_SELFTEST" as INIT
  state "ACCESS_STANDBY" as STANDBY
  state "ZONE_REGULATE" as ZONE
  state "DEFROST_PRIORITY" as DEFROST
  state "REAR_ZONE_BRIDGE" as REAR
  state "FLAP_STALL_RECOVERY" as STALL
  state "THERMAL_DERATE" as DERATE
  state "LIMP_DEFROST_SAFE" as LIMP
  state "SERVICE_CALIBRATION" as SERVICE
  [*] --> PARKED
  PARKED --> INIT: LIN wake 250 us to 5 ms or preconditioning wake
  INIT --> STANDBY: Wake qualified within 10 ms
  STANDBY --> ZONE: Power mode RUN and coding CRC valid
  INIT --> LIMP: Coding CRC or self-test failure
  ZONE --> DEFROST: Defrost or demist request valid
  ZONE --> REAR: Rear setpoint active and rear bus healthy
  REAR --> ZONE: Rear request complete or rear timeout
  DEFROST --> ZONE: Defrost cleared and demist hysteresis elapsed
  ZONE --> STALL: Flap Hall no-progress or stall
  DEFROST --> DERATE: Blower current or junction limit
  DERATE --> DEFROST: Temperature recovered
  DERATE --> LIMP: Blower thermal cut-off
  STALL --> ZONE: Reversal or recovery complete
  STALL --> LIMP: Stall persists with defrost flap blocked
  ZONE --> LIMP: E2E SecOC LIN timeout or eFuse trip
  DEFROST --> LIMP: Defrost E2E failure or blower loss
  LIMP --> ZONE: Fault cleared and authenticated reset
  ZONE --> SERVICE: Tester present and speed under 5 km/h
  SERVICE --> ZONE: Routine complete and CRC stored
  SERVICE --> LIMP: Calibration CRC invalid
  ZONE --> STANDBY: IG off and standby timer elapsed
  STANDBY --> PARKED: Sleep delay 2 to 5 s and LIN go-to-sleep
```

### 5.1 Cross-domain signal and service contract

All cycles, timeouts, byte orders and thresholds are *(illustrative)* / *(assumption)* unless a reference is given.

| Signal / service | Producer → consumer | Transport and protection | Cycle / timeout | Safe default |
|---|---|---|---|---|
| `DefrostReq` | `ECU-BD-BCM` / `ECU-BD-RLS` / `HPC-CENTRAL` → `ZCU-FL` → `ECU-BD-CLIM-Z` | CAN FD, E2E Profile 2, SecOC MAC | 50 ms / 300 ms | Local fresh-air defrost default |
| `ClimateSetpoint`, `AirDistCmd`, `RearSetpoint` | `HPC-CENTRAL` / `ZCU-RL/RR` → `ECU-BD-CLIM-Z` | CAN FD E2E Profile 2, SOME/IP client gateway | 100 ms / 300 ms | Hold last zone setpoint, defrost unaffected |
| `ShedCommand`, `EFuseTrip` | `ECU-EN-PWR`, `ECU-EN-EFUSE` → `ZCU-FL` | CAN FD E2E + hardware eFuse group | Event / 100 ms | Shed rear blower first, preserve front defrost |
| `FlapPosCmd`, `BlowerDutyCmd` | `ECU-BD-CLIM-Z` → LIN flap/blower responders | LIN 2.2A / ISO 17987, 19.2–20 kbit/s, enhanced checksum + counter | 20–50 ms / 150 ms | Spring return fresh-air flap, responder blower off |
| `DefrostActive`, `ClimateZoneStatus`, `BlowerFaultBitmap` | `ECU-BD-CLIM-Z` → `ECU-BD-BCM` / `HPC-CENTRAL` | CAN FD E2E Profile 2, SOME/IP via gateway | 100 ms / 300 ms | Report defrost degraded, no exterior-light command |
| UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` | `ECU-SY-DCM` → `ZCU-FL` and LIN NAD | DoIP + `0x27`/`0x29` gate, UDSonLIN `0x3C`/`0x3D` *[Ref 7, Ref 16]* | P2 50 ms, P2* 5000 ms, S3 5000 ms, N_As 1000 ms *(standard)* | Deny writes, preserve defrost-safe state |

### 5.2 Scheduling and resource budget

| OS task / runnable | Period *(illustrative)* | Priority | ASIL partition | WCET budget *(illustrative)* | SWC owner |
|---|---|---|---|---|---|
| `10ms_SafetyInput` (E2E/SecOC status, flap Hall, blower current) | 10 ms | Highest | ASIL B | 1.2 ms | `SWC-BD-ZONE-SETPOINT`, `SWC-BD-DIAG` |
| `20ms_DefrostAndBlower` (defrost priority, blower duty) | 20 ms | High | ASIL B | 2.0 ms | `SWC-BD-ZONE-SETPOINT`, `SWC-BD-AIR-DIST` |
| `50ms_LinAirDistTx` (flap/blower LIN schedule) | 50 ms | High | ASIL B / QM | 1.6 ms | `SWC-BD-AIR-DIST`, `SWC-BD-REAR-BRIDGE` |
| `100ms_ZoneRegulation` (setpoint math, rear bridge) | 100 ms | Medium | QM | 2.4 ms | `SWC-BD-ZONE-SETPOINT`, `SWC-BD-REAR-BRIDGE` |
| `100ms_DiagAndPublish` (Dem, UDS, status PDU) | 100 ms | Low | QM / ASIL B monitor | 2.0 ms | `SWC-BD-DIAG` |
| Background (NVM, CRC, parked low-Iq coordination) | Event | Lowest | QM | 2.8 ms | `SWC-BD-DIAG` |

Flash/RAM budget: 88 KB flash and 22 KB RAM *(illustrative)* within `ZCU-FL`; static allocation only, no heap.

---

## 6. Per-SWC Detailed Design

Four SWCs implement the domain 04 canonical set (`SWC-BD-ZONE-SETPOINT`, `SWC-BD-AIR-DIST`, `SWC-BD-REAR-BRIDGE`, `SWC-BD-DIAG`). All cycles, thresholds, currents and DTC/DID/RID numbers in Section 6 are *(illustrative)* / *(assumption)* unless tied to a numbered reference.

### 6.1 `SWC-BD-ZONE-SETPOINT` — Zone Setpoint Arbitration and Defrost Priority

**Role / ASIL:** ASIL B defrost / QM comfort *(illustrative)*. **Status**: Approved · `**Implements**: REQ-CLIMZ-FN-001, REQ-CLIMZ-SF-003, REQ-CLIMZ-PT-002`. AUTOSAR CP: ASIL B runnable group on `20ms_DefrostAndBlower`, RTE ports `ClimateSetpoint`, `DefrostReq`, `AmbientLux`, `RainIntensity`, `DefrostOverrideOut`.

#### Diagram 6 — `SWC-BD-ZONE-SETPOINT` block architecture (SWE.2)

```mermaid
flowchart TD
  SET["RTE ClimateSetpoint per zone"] --> ARB["Zone setpoint arbiter"]
  DEF["RTE DefrostReq and demist predicates"] --> PRIO["Defrost priority gate"]
  SENS["AmbientLux RainIntensity cabin humidity"] --> PRIO
  PRIO --> ARB
  ARB --> OUT["RTE DefrostOverrideOut and target temperatures"]
  ARB --> SAFE["Dual-inverted defrost enable and fresh-air command"]
```

#### Diagram 7 — `SWC-BD-ZONE-SETPOINT` decision flowchart (SWE.3)

```mermaid
flowchart TD
  START["Receive zone and defrost inputs"] --> OK{"E2E SecOC and dual-inverted enable OK"}
  OK -->|"No"| DEFSAFE["Force fresh-air defrost default and Dem event"]
  OK -->|"Yes"| REQ{"Defrost or demist predicate true"}
  REQ -->|"Yes"| MAX["Override comfort recirculation OFF max blower"]
  REQ -->|"No"| HYST{"Demist hysteresis elapsed"}
  HYST -->|"No"| MAX
  HYST -->|"Yes"| ZONE["Compute bounded driver passenger rear targets"]
  MAX --> OUT["Publish DefrostOverrideOut"]
  ZONE --> OUT
```

#### Diagram 8 — `SWC-BD-ZONE-SETPOINT` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant BCM as ECU-BD-BCM
  participant ZONE as SWC-BD-ZONE-SETPOINT
  participant AIR as SWC-BD-AIR-DIST
  participant DEM as Dem and FiM
  BCM->>ZONE: DefrostReq E2E_OK SecOC_OK
  ZONE->>ZONE: Check dual-inverted enable and demist hysteresis
  alt Valid defrost request
    ZONE->>AIR: DefrostOverrideOut recirculation OFF and max blower
    AIR-->>ZONE: Defrost airflow confirmation
  else E2E or enable fault
    ZONE->>AIR: Fresh-air defrost default
    ZONE->>DEM: Report B2216-01 with snapshot
  end
```

### 6.2 `SWC-BD-AIR-DIST` — Flap and Blower Actuator Control

**Role / ASIL:** ASIL B defrost / QM comfort *(illustrative)*. **Status**: Approved · `**Implements**: REQ-CLIMZ-FN-002, REQ-CLIMZ-EN-002, REQ-CLIMZ-SF-002`. AUTOSAR CP: `50ms_LinAirDistTx`, RTE ports `DefrostOverrideOut`, `AirDistCmd`, `FlapHallPos`, `BlowerCurrent`, `FlapCmdOut`, `BlowerDutyOut`.

#### Diagram 9 — `SWC-BD-AIR-DIST` block architecture (SWE.2)

```mermaid
flowchart TD
  CMD["RTE DefrostOverrideOut and AirDistCmd"] --> LIM["Flap travel and blower stage limiter"]
  HALL["Flap Hall and end-stop status"] --> PLL["Closed-loop flap position controller"]
  CUR["Blower current and eFuse trip"] --> OCP["Overcurrent and stall detector"]
  LIM --> DRV["LIN flap and blower command builder"]
  PLL --> DRV
  OCP --> DRV
  DRV --> OUT["RTE FlapCmdOut and BlowerDutyOut"]
  DRV --> DEM["Dem stall and blower fault events"]
```

#### Diagram 10 — `SWC-BD-AIR-DIST` decision flowchart (SWE.3)

```mermaid
flowchart TD
  REQ["Flap and blower command"] --> DEF{"Defrost override active"}
  DEF -->|"Yes"| FORCE["Recirculation OFF and defrost flap to fresh-air max"]
  DEF -->|"No"| NORMAL["Map target zone to flap and blower stage"]
  FORCE --> STALL{"Flap Hall progress within timeout"}
  NORMAL --> STALL
  STALL -->|"No"| REV["Cut flap motor and report stall DTC"]
  STALL -->|"Yes"| OCP{"Blower current and eFuse nominal"}
  OCP -->|"No"| CUT["Latch off blower channel and report DTC"]
  OCP -->|"Yes"| SEND["Send LIN frames with enhanced checksum and counter"]
  REV --> DEM["Command fresh-air default if achievable"]
```

#### Diagram 11 — `SWC-BD-AIR-DIST` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant ZONE as SWC-BD-ZONE-SETPOINT
  participant AIR as SWC-BD-AIR-DIST
  participant FLAP as LIN flap responder
  participant BLOW as LIN blower responder
  participant DEM as Dem and FiM
  ZONE->>AIR: DefrostOverrideOut and flap targets
  AIR->>FLAP: LIN FlapCmdOut with counter
  AIR->>BLOW: LIN BlowerDutyOut with counter
  FLAP-->>AIR: Hall position stall and Response_Error
  BLOW-->>AIR: Motor current NTC and eFuse status
  alt Flap stall or blower overcurrent
    AIR->>FLAP: Cut motor and fallback to fresh-air default
    AIR->>DEM: Report B2216-02 or B2216-04 with snapshot
  else Actuators confirmed
    AIR-->>ZONE: Airflow achieved
  end
```

### 6.3 `SWC-BD-REAR-BRIDGE` — Rear-Zone LIN Gateway and Blower Coordination

**Role / ASIL:** QM with ASIL B rear-defog reporting *(illustrative)*. **Status**: Approved · `**Implements**: REQ-CLIMZ-FN-003, REQ-CLIMZ-IF-002, REQ-CLIMZ-EN-003`. AUTOSAR CP: `100ms_ZoneRegulation`, RTE ports `RearSetpoint`, `RearBlowerCmd`, `RearZoneStatus`, `ShedCommand`.

#### Diagram 12 — `SWC-BD-REAR-BRIDGE` block architecture (SWE.2)

```mermaid
flowchart TD
  REAR["CAN FD RearSetpoint and rear defog"] --> VAL["E2E and rear-zone coding gate"]
  SHED["ShedCommand from ZCU-FL"] --> PRIO["Rear shed priority gate"]
  VAL --> GATE["Rear command arbiter"]
  PRIO --> GATE
  GATE --> LIN["Rear LIN commander frames to ZCU-RL RR"]
  LIN --> FB["Rear blower and flap status feedback"]
  FB --> PUB["RTE RearZoneStatus and ShedAck"]
  FB --> DEM["Dem rear LIN timeout events"]
```

#### Diagram 13 — `SWC-BD-REAR-BRIDGE` decision flowchart (SWE.3)

```mermaid
flowchart TD
  IN["Rear setpoint or shed received"] --> OK{"E2E valid and rear coded"}
  OK -->|"No"| SAFE["Hold rear safe state and report DTC"]
  OK -->|"Yes"| SHED{"Crank shed active"}
  SHED -->|"Yes"| OFF["Rear blower off send ShedAck"]
  SHED -->|"No"| TIMEOUT{"Rear LIN responses within 150 ms"}
  TIMEOUT -->|"No"| ISO["Isolate rear zone while front defrost continues"]
  TIMEOUT -->|"Yes"| APPLY["Forward rear flap and blower commands"]
  APPLY --> PUB["Publish RearZoneStatus"]
  OFF --> PUB
```

#### Diagram 14 — `SWC-BD-REAR-BRIDGE` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant ZR as ZCU-RL or ZCU-RR
  participant BRIDGE as SWC-BD-REAR-BRIDGE
  participant RBLOW as Rear LIN blower module
  participant DEM as Dem and FiM
  ZR->>BRIDGE: RearSetpoint and rear defog E2E Profile 2
  BRIDGE->>BRIDGE: Check E2E coding and crank shed
  alt Rear zone healthy and not shed
    BRIDGE->>RBLOW: Rear blower and flap commands with counter
    RBLOW-->>BRIDGE: Rear current and Hall status
    BRIDGE-->>ZR: RearZoneStatus nominal
  else Rear LIN timeout or crank shed
    BRIDGE->>RBLOW: Rear blower off
    BRIDGE->>DEM: Report B2216-05 or U0140
    BRIDGE-->>ZR: Rear zone degraded and front defrost retained
  end
```

### 6.4 `SWC-BD-DIAG` — Fault, Defrost Limp-Home and Diagnostics Supervisor

**Role / ASIL:** QM with ASIL B fault reporting interface *(illustrative)*. **Status**: Approved · `**Implements**: REQ-CLIMZ-DI-001..003, REQ-CLIMZ-SE-002..003, REQ-CLIMZ-PT-003, REQ-CLIMZ-CF-001`. AUTOSAR CP: Dem/FiM/Dcm/NvM integration, UDSonLIN gateway, RXSWIN readout, parked-current coordination.

#### Diagram 15 — `SWC-BD-DIAG` block architecture (SWE.2)

```mermaid
flowchart TD
  EV["Dem events from zone air dist and rear bridge"] --> FIM["FiM inhibition and defrost-safe arbiter"]
  UDS["DoIP UDS 0x27 or 0x29"] --> DCM["Dcm session and security handler"]
  DCM --> ROUT["0x31 EOL flap and blower routines"]
  DCM --> GW["UDSonLIN 0x3C 0x3D NAD gateway"]
  FIM --> NVM["NvM snapshot CRC coding and RXSWIN"]
  ROUT --> NVM
  GW --> NODE["LIN flap and blower responders"]
  FIM --> PUB["Defrost degraded and status PDU"]
```

#### Diagram 16 — `SWC-BD-DIAG` decision flowchart (SWE.3)

```mermaid
flowchart TD
  EV["Fault event or diagnostic request"] --> AUTH{"0x27 or 0x29 authorisation valid"}
  AUTH -->|"No"| NRC["Return NRC 0x33 and log security event"]
  AUTH -->|"Yes"| INTERLOCK{"Speed under 5 km/h for actuator routine"}
  INTERLOCK -->|"No"| NRC2["Return NRC 0x22"]
  INTERLOCK -->|"Yes"| CRC{"Coding calibration and RXSWIN CRC valid"}
  CRC -->|"No"| LIMP["Default-to-defrost coding and DTC B2216-09"]
  CRC -->|"Yes"| RUN["Execute 0x31 routine store snapshot and CRC"]
  RUN --> SLEEP{"No activity after sleep delay"}
  SLEEP -->|"Yes"| PARK["Enter parked ultra-low-current state"]
```

#### Diagram 17 — `SWC-BD-DIAG` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant TST as Authorised tester over DoIP
  participant DCM as ECU-SY-DCM and SWC-BD-DIAG
  participant ZCU as ZCU-FL diagnostic gateway
  participant NODE as LIN flap responder
  TST->>DCM: 0x29 Authentication APCE
  DCM-->>TST: Positive response and session key
  TST->>DCM: 0x31 RoutineControl flap end-stop learn
  DCM->>DCM: Check standstill and CRC
  DCM->>ZCU: UDSonLIN 0x3C routed to flap NAD
  ZCU->>NODE: 0x3C segmented request
  NODE-->>ZCU: 0x3D learn result
  ZCU-->>DCM: Routed response
  DCM->>DCM: Store pass fail and CRC in NvM
  DCM-->>TST: 0x31 positive response
```

### 6.5 SWE.4 code-level design guard (MISRA C:2025 / CERT C)

Safety-relevant defrost actuation uses static allocation, bounded loops, explicit initialization and dual-inverted safety storage; E2E/SecOC status and recirculation-inhibit state are checked before any defrost/blower write *(illustrative pattern)*.

```c
/* SWE4-CLIMZ-001: defensive defrost actuator guard, MISRA C:2025 / CERT C style */
typedef struct {
    uint8_t  defrost_req;
    uint8_t  recirc_req;
    uint8_t  blower_level;
    uint8_t  counter;
} DefrostCmdType;

static uint32_t g_defrost_enable_primary;   /* 0xA55A5AA5U = enabled */
static uint32_t g_defrost_enable_inverse;   /* 0x5AA5A55AU = inverse */

static boolean CLIMZ_IsSafeDefrostEnable(void) {
    return ((g_defrost_enable_primary == 0xA55A5AA5U) &&
            (g_defrost_enable_inverse == 0x5AA5A55AU));
}

static Std_ReturnType CLIMZ_ApplyDefrost(const DefrostCmdType *cmd,
                                         E2E_CheckStatusType e2e_status,
                                         boolean secoc_ok) {
    Std_ReturnType ret = E_NOT_OK;
    DefrostCmdType safe_cmd = CLIMZ_DEFROST_DEFAULT; /* recirc OFF, max blower */
    if ((cmd == NULL_PTR) || (FALSE == CLIMZ_IsSafeDefrostEnable())) {
        Dem_ReportErrorStatus(CLIMZ_DEM_SAFE_ENABLE_FAIL, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if ((E2E_OK == e2e_status) && (TRUE == secoc_ok) &&
        (cmd->blower_level <= CLIMZ_BLOWER_MAX)) {
        safe_cmd = *cmd;
        if (safe_cmd.defrost_req != 0U) {
            safe_cmd.recirc_req = 0U; /* recirculation physically inhibited */
        }
    } else {
        Dem_ReportErrorStatus(CLIMZ_DEM_E2E_SECOC_FAIL, DEM_EVENT_STATUS_FAILED);
    }
    /* Bounded fixed-count loop over compiled air-flap channels */
    for (uint8_t i = 0U; i < CLIMZ_FLAP_CHANNEL_COUNT; ++i) {
        (void)CLIMZ_WriteFlap(i, &safe_cmd);
    }
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated Failure Modes, DTC and UDS Matrix

All DTC hex codes, DID/RID numbers and thresholds are *(illustrative)*. DTC status bits, snapshot records and UDS negative responses follow [Ref 7]; UDSonLIN routing follows [Ref 16].

| DTC *(illustrative)* | Failure mode | Detection | Safe reaction | UDS evidence |
|---|---|---|---|---|
| `B2216-00` | Multi-zone climate aggregate failure | Aggregated ASIL/QM fault | Fresh-air defrost default | `0x19 0x02`, `0x22 0xF190` |
| `B2216-01` | Defrost E2E / SecOC / timeout | CRC, counter, Data-ID, MAC, 300 ms | Local defrost default, inhibit recirculation | `0x22 0xF1A0` last valid `DefrostReq` |
| `B2216-02` | Flap stall or Hall implausible | Position delta vs time and end-stop | Motor cut, fresh-air default if achievable | `0x31 0x0501`, `0x22 0xF1A1` |
| `B2216-03` | Cabin / rear temperature or humidity sensor fault | Range, stuck and cross-plausibility | Degraded comfort control, defrost retained | `0x22 0xF1A2` |
| `B2216-04` | Blower overcurrent / eFuse I2t trip | eFuse analog current sense | Latch-off channel, report defrost degraded | `0x22 0xF191` supply snapshot |
| `B2216-05` | Rear-zone LIN timeout or NAD fault | 150 ms frame timeout | Isolate rear zone, front defrost retained | `0x19 0x0A` |
| `B2216-06` | Recirculation flap stuck closed | Flap Hall vs command | Force fresh-air default and driver warning | `0x22 0xF1A1` |
| `B2216-07` | Blower MOSFET over-temperature | NTC + current model | Derate blower stage then cut | `0x22 0xF1A3` |
| `B2216-08` | Supply undervoltage / crank shed / watchdog | Voltage monitor + WdgM | Shed rear blower first, preserve defrost | `0x22 0xF191` |
| `B2216-09` | Coding, calibration or RXSWIN CRC invalid | NVM CRC at boot and runtime | Default-to-defrost coding | `0x27`/`0x29` gated `0x2E` |
| `U0140` | Lost communication with zone / HMI master | Heartbeat timeout 300 ms *(illustrative)* | Hold local defrost capability | `0x19 0x0A` |

UDS services: `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x27` SecurityAccess, `0x29` Authentication, `0x2E`, `0x31`, `0x19`, `0x14` *[Ref 7]*. P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*. Gateway routing over DoIP and UDSonLIN `0x3C`/`0x3D` with classic checksum on diagnostic frames and N_As 1000 ms *[Ref 16]*.

---

## Reality Cross-Check

- **Split of logic and air-handling power electronics (G-08).** Production three-zone systems use a dedicated climate control unit with front and rear LIN blower modules and 5–8 LIN flap actuators, with full flap travel 2–5 s and research-controller tracking targets of 0.1 K / 0.3 K *[Ref 13]*. The catalogue `ECU-BD-CLIM-Z` (`ZCU-FL`, `S32K3`, `LIN, CAN FD, SOME/IP`) therefore maps to control logic in `ZCU-FL` plus persistent LIN air-handling nodes and rear blower feed via `ZCU-RL`/`ZCU-RR`; the LIN flap-master owner is explicitly `ZCU-FL` in this topology. `ECU-BD-HVAC` remains the air-handling companion function.
- **ASIL scope is defrost only (G-03).** Catalogue `ASIL-B` is *(illustrative pending OEM HARA)* and must not be read as blanket ASIL B over comfort temperature control; safety goal, FTTI and DFA over shared blower eFuse, KL30 and crank-shed arbitration require OEM sign-off, with ISO 26262-9:2018 Clause 5.4.9 / Table 1 governing any decomposition *[Ref 14]*.
- **µA parked current supersedes mA targets (G-01).** Sourced <100 µA per 12 V ECU target supersedes earlier mA-class budgets; blower controller standby <10 µA, verified with LV 124 E-19 after 2 h soak *[Ref 10]*.
- **LIN/UDSonLIN diagnostics (G-10).** LIN 2.2A / ISO 17987 enhanced checksum applies to application frames, while `0x3C`/`0x3D` diagnostic frames use classic checksum; UDSonLIN N_As is 1000 ms and the LIN master acts as diagnostic gateway *[Ref 2, Ref 3, Ref 16]*. `0x27` SecurityAccess and `0x29` Authentication are distinct per ISO 14229-1:2026; UN R156 01 series (in force 2026-06-04) requires per-approval RXSWIN protection and rollback gating *[Ref 7, Ref 15]*.
- **ISO 21448:2022 SOTIF for defrost and fog inference.** Failure to command defrost caused by humidity/frost-risk misclassification, recirculation latch or sensor fouling is an intended-functionality visibility hazard without an E/E fault; complement ISO 26262 with ISO 21448:2022 scenario-based verification ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26) and retain OEM HARA-derived FTTI for forward-visibility loss.
- **Contradictions and open calibration ledger.** (1) `ECU-BD-CLIM-Z` and `ECU-BD-HVAC` overlap in domain §6; this dossier fixes the boundary as multi-zone arbitration/bridge in `ZCU-FL` vs front air-handling actuation. (2) Defrost override can originate from G3 (`HPC-CENTRAL`) or G2 (`ECU-BD-BCM`/`ECU-BD-RLS`), so the local G2 defrost default must hold if G3 commands are lost. (3) Calibration ledger: OEM HARA ASIL and FTTI/EOTTI for defrost; 0.1 K / 0.3 K comfort targets vs production controller; flap stall thresholds and reversal travel; blower eFuse I2t vs wire gauge/inrush; crank shed order; LIN schedule, NAD and UDSonLIN route map across ZCU ↔ rear zone; cabin/rear sensor plausibility; µA sleep allocation; production DTC/DID/RID numbers; per-approval RXSWIN register.

---

## References

1. EUR-Lex. [Regulation (EU) 2026/2595 — UN Regulation No. 48, installation of lighting and light-signalling devices (visibility boundary context)](https://eur-lex.europa.eu/eli/reg/2026/2595) (accessed 2026-12-26).
2. LIN-CiA. [LIN Specification Package 2.2A](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [LIN standards overview](https://lin-cia.org/standards) (accessed 2026-12-26).
3. ISO. [ISO 17987-3:2025 — Road vehicles, Local Interconnect Network (LIN), Part 3: Protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
5. ISO. [ISO 26262-6:2018 — Road vehicles, functional safety, product development at the software level](https://www.iso.org/standard/68388.html) (accessed 2026-12-26).
6. AUTOSAR. [AUTOSAR_CP_SWS_E2ELibrary R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_CP_SWS_RTE R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf) (accessed 2026-12-26).
7. ISO. [ISO 14229-1:2026 — Unified diagnostic services (UDS) application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-26).
8. ISO. [ISO 26262-4:2018 — Road vehicles, functional safety, product development at the system level](https://www.iso.org/standard/68386.html) (accessed 2026-12-26).
9. ISO. [ISO 16750-2:2023 — Road vehicles, environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
10. Low-Iq automotive electronics design references: [low quiescent-current design note SSZT115](https://www.ti.com/lit/ta/sszt115/sszt115.pdf), [SLVAFN1 low-Iq sleep reference](https://www.ti.com/document-viewer/lit/html/SLVAFN1/GUID-5E54AC1F-2A51-466F-A622-F98558154571), [NHTSA TSB 2016076/13 whole-vehicle sleep reference](https://static.nhtsa.gov/odi/tsbs/2026/MC-11027254-0001.pdf) (accessed 2026-12-26).
11. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
12. Public climate control architecture references: [HVAC ECU architecture guide](https://www.embien.com/automotive-insights/climate-control-module-ecu-hvac-architecture) and [RWTH Aachen MPC climate control publication](https://www.irt.rwth-aachen.de/cms/irt/forschung/publikationen/~iupf/details?file=986972&lidx=1) (accessed 2026-12-26).
13. Public three-zone climate system documentation: [SSP 727 climate control system](http://superetka.com/ssp/pdf/727_en.pdf) and [HVAC architecture guide](https://www.embien.com/automotive-insights/climate-control-module-ecu-hvac-architecture) (accessed 2026-12-26).
14. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses, Clause 5.4.9 and Table 1](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) (accessed 2026-12-26).
15. ISO/SAE. [ISO/SAE 21434:2021 — cybersecurity engineering](https://www.iso.org/standard/70918.html), EUR-Lex. [UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) and UNECE. [ECE/TRANS/WP.29/2025/142 — UN R156 01 series](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) (accessed 2026-12-26).
16. ISO. [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7 sample text](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [UDSonLIN timing reference (N_As 1000 ms)](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
17. Automotive smart high-side switch public product documentation: [automotive eFuse with adjustable current trip and I2t wire protection](https://www.infineon.com/products/power/efuses/automotive/profet-wire-guard-12v-automotive) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) · [sibling ECU-BD-HVAC](./ecu-bd-hvac.md).

