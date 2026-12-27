# ECU-BD-HLD-L ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hld-l.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-l.md).

# ECU-BD-HLD-L — Left Matrix / Adaptive Headlamp Driver: Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-BD-HLD-L` · **Domain:** D4 Body, Comfort & Lighting (`ECU-BD-*`)  
**Level chain:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Branch:** `research/domain-ecu-vmodel-deep-research` · **Date:** 2026-12-26  
**Parent:** [book/01d-domain-ecu-vmodel/README.md](../README.md)  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md)

**Conformance intent.** This dossier derives one canonical logical ECU function from the 153-ID catalogue into use cases, all 8 mandatory requirement types, an ASPICE/ISO 26262 V-Model chain with paired test plans, four AUTOSAR Classic software components and their module/coding contracts, DTC/UDS behaviour, and a standards-based reality cross-check. All ASIL, FTTI, cycle times, currents, powers, thresholds, DTC hex values and DID/RID numbers are *(illustrative)* or *(assumption)* unless explicitly tied to a numbered reference in `## References`. Local-only tooling (`specify`, `spec-kit-v-model`, `.opencode/`, `.specify/`, `Task.md`, agent playbook) is referenced only as plain code, never as a link.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-BD-HLD-L` is the **left front adaptive matrix headlamp driver function**: it converts E2E/SecOC-protected AFS and adaptive driving beam (ADB) commands from `HPC-ADAS` and `ECU-BD-LCM` via `ZCU-FL` into per-segment constant-current LED actuation, while maintaining a legally compliant dipped beam (Class C) under every fault, command loss, thermal overrun or supply dip. It is a **logical ECU function hosted in `ZCU-FL`**, not a separate metal enclosure; the physical front-left lamp module carries the LED matrix, constant-current driver ASIC/PMIC, local thermal sensor and leveling actuator, while the zone MCU runs the safety-relevant control SWCs *[Ref 1, Ref 3]*.

| Property | Value | Basis |
|---|---|---|
| Catalogue row | `ECU-BD-HLD-L`, Adaptive Matrix Headlight ECU — Left, `WEB-B`, `ZCU-FL`, `S32K3 + LED matrix driver`, `CAN FD, LIN`, `ASIL-B`, `ZCU` | [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; [D4 domain](../domains/04-body-comfort-lighting.md) §6 |
| Host / SoC class | `ZCU-FL` zonal MCU; catalogue `S32K3`-class MCU plus multi-channel constant-current LED matrix driver and local high-side eFuse channel *(illustrative selection)* | Catalogue SoC class *(illustrative)* |
| Stack | AUTOSAR Classic Platform R24-11: RTE/VFB, Com/PduR/CanIf/LinIf, E2E Transformer Profile 2, SecOC over CAN FD, Dem/FiM/Dcm/NvM/WdgM, UDS + UDSonLIN *[Ref 6, Ref 7, Ref 8, Ref 9]* | Standard-based |
| Safety target | ASIL B *(illustrative pending OEM HARA)*; safe state = compliant Class C low beam or lamps off if supply/thermal limit breached; AFS failure tell-tale non-flashing *[Ref 1]* | [Ref 1], [Ref 4], [Ref 5] |
| Power envelope | 12 V nominal, ISO 16750-2 code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start, -14 V / 60 s reverse polarity *[Ref 10]*; matrix + DRL + turn peak 55 W and steady low-beam 28 W *(illustrative)*; sleep < 2 mA per lamp channel *(assumption)* | [Ref 10], rest *(illustrative)* / *(assumption)* |
| Thermal envelope | LED-board ambient -40 to 85 degC, driver junction up to 125 degC with derate start at 105 degC and hard cut at 125 degC *(illustrative)*; derate always terminates in compliant low beam before shutdown | *(illustrative)* |
| Timing envelope | ADB shading cyclohexic 20 ms, command-loss fallback under 100 ms, fault-handling time interval (FTTI) under 200 ms from fault to safe low beam *(illustrative)*; UN R48 automatic dipped-beam ON within 2 s below 1,000 lx and OFF in 5–300 s above 7,000 lx *[Ref 1, Ref 2]* | [Ref 1, Ref 2], rest *(illustrative)* |

### 1.1 Placement gate decision G1–G5

| Gate | Canonical decision rule | Application to `ECU-BD-HLD-L` |
|---|---|---|
| **G1** | ASIL-D / FTTI under 20 ms / direct fail-safe actuator loop → `EDGE-LOCAL` or `SAFETY-ISLAND` | **Not primary.** Target ASIL B and FTTI under 200 ms *(illustrative)* permit ZCU hosting; a hardware eFuse/comparator cut-off on the LED driver board provides the fast local safe path without dedicated edge MCU *(assumption)*. |
| **G2** | Regional I/O, power distribution, local actuation, high channel count → `ZCU-<POS>` | **Governing gate.** Front-left lamp connector, CAN FD zone access, LIN matrix driver channel, eFuse group and thermal ADC all reside in the `ZCU-FL` I/O island. |
| **G3** | Fusion, optimisation, graphics, OTA orchestration → `HPC-*` | **Client only.** ADB object/shading planning runs on `HPC-ADAS`; power mode, variant coding and OTA campaign run on `HPC-CENTRAL`; this ECU consumes the resulting protected commands. |
| **G4** | Redundancy, portability, failover → `SHARED` | **Active.** Right-hand `ECU-BD-HLD-R` mirrors shading symmetry state; peer `ZCU-FR` / `ECU-BD-LCM` can assert symmetric low-beam fallback on `ZCU-FL` heartbeat loss *(assumption)*; dual-inverted safety enable storage and independent watchdog cover latent faults. |
| **G5** | Certified supplier black box → retain `EDGE-LOCAL` | **Not used** for functional partitioning. The LED matrix driver is treated as an intelligent actuator with documented HSI and a hardware safe state, not a recertification boundary. |

**Gate path:** `G2` primary + `G4` failover/mirroring; `G1` conditional hardware-only cut-off island if OEM HARA allocates a shorter FTTI; `G3` command producer; `G5` unused. This matches canonical `G2 + G4` in [D4 domain](../domains/04-body-comfort-lighting.md) §6.

### 1.2 Variant applicability

| Variant | Applicability of `ECU-BD-HLD-L` | Configuration delta *(assumption)* |
|---|---|---|
| `VAR-CEV-001` | Optional matrix ADB; Class C/V passing beam + DRL + turn mandatory | Matrix segment count 12 *(illustrative)*; E/W/T classes disabled by coding if not type-approved |
| `VAR-PSUV-001` | Full matrix ADB with AHB shading, V/E/W/T AFS classes, cornering/bending T-signal, leveling | Matrix segment count 24–32 *(illustrative)*; UN R48/R123 market coding enabled |
| `VAR-CVAN-001` | Class C + V basic passing beam, DRL/turn, reinforced thermal duty for 24 V option | ADB and bending mode coded off; 24 V load-dump and eFuse trip curve variant *(assumption)* |

Variant coding is authenticated NVM with CRC and fails to compliant Class C low beam on invalid configuration; no source fork per variant (`REQ-BD-CF-001`, `REQ-BD-CF-003` in [D4 domain](../domains/04-body-comfort-lighting.md)).

---

## 2. Use-Case Catalogue (`UC-HLD-*`)

ASIL, budgets, counts and currents are *(illustrative)* unless a reference is given. Trace anchors use canonical D4 IDs.

| ID | Use case | Trigger / preconditions | Lead actors | Safety / ASIL *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-HLD-01` | Compliant Class C dipped beam and manual high beam | Lighting switch ON or automatic low-beam request; KL15 RUN | `HPC-CENTRAL`, `ECU-BD-LCM`, `ECU-BD-HLD-L` | ASIL B (visibility) | Class C low beam within 2 s below 1,000 lx *[Ref 1, Ref 2]*; manual high beam ON/OFF by simple immediate action, no sub-menu *[Ref 1]* | `REQ-BODY-EXT-011`, [Ref 1] |
| `UC-HLD-02` | Adaptive driving beam with glaring-vehicle bean shading | `HPC-ADAS` detects oncoming/preceding vehicle or bicycle; ADB enabled; lamps healthy | `HPC-ADAS`, `ZCU-FL`, `ECU-BD-HLD-L` | ASIL B (anti-glare and availability) | E2E Profile 2 + SecOC shaded segment mask at 20 ms cycle *(illustrative)*; symmetric left/right bean; ADB off above 7,000 lx *[Ref 1]* | `REQ-BODY-EXT-011`, `UC-BD-03`, [Ref 1] |
| `UC-HLD-03` | AFS class transitions C / V / E / W and bending T-signal | Speed, road luminance, wiper/wetness, steering angle inputs | `HPC-ADAS`, `ECU-BD-RLS`, `ECU-BD-LCM`, `ECU-BD-HLD-L` | ASIL B | V only at or below 60 km/h or 50 km/h or 1 cd/m2 / 10 lx; E only above 60 km/h plus motorway or above 110 km/h / E1-E3; W only with fog off and wetness or wiper >= 2 min; T only with steering or trajectory and radius <= 500 m *[Ref 1]* | `REQ-BODY-EXT-011`, [Ref 1, Ref 3] |
| `UC-HLD-04` | DRL, turn indicator and hazard choreography | Ignition ON, stalk or hazard switch, crash event | `ECU-BD-COL`, `ECU-BD-BCM`, `ECU-BD-HLD-L` | QM / ASIL B on crash path | Constant-current DRL dimming with low-beam priority; turn/hazard flash at 1.5 Hz *(illustrative)*; crash overrides to hazard ON | `REQ-BODY-EXT-011`, `UC-BD-10` |
| `UC-HLD-05` | Automatic headlamp activation and daylight switch-off | Ambient lux from `ECU-BD-RLS` crosses thresholds | `ECU-BD-RLS`, `ZCU-FL`, `ECU-BD-HLD-L` | ASIL B | ON within 2 s below 1,000 lx; OFF after 5–300 s above 7,000 lx; no flicker on hysteresis band *[Ref 1, Ref 2]* | `REQ-BODY-EXT-011`, [Ref 1, Ref 2] |
| `UC-HLD-06` | Thermal derate, crank dip and limp-home fallback | Junction temperature rise, ISO 16750-2 supply dip, eFuse trip | `ECU-EN-EFUSE`, `ECU-EN-PWR`, `ECU-BD-HLD-L` | ASIL B | Stepwise matrix current derate, then compliant Class C low beam, then off if eFuse trips; non-flashing AFS failure tell-tale *[Ref 1]* | `REQ-BODY-SYS-029`, `REQ-BD-EN-003`, [Ref 1, Ref 10] |
| `UC-HLD-07` | Diagnostics, EOL calibration and signed rollback | Authorised tester via DoIP/UDS; signed OTA campaign | `ECU-SY-DCM`, `ECU-SY-OTA`, `ZCU-FL` | QM / security-critical | `0x27`/`0x29` gated `0x2E` and `0x31` routines for segment open/short test, leveling learn and lux hysteresis; DTC snapshot; rollback preserves coding | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-028`, [Ref 8] |

---

## 3. Mandatory Requirement Types (8 types, 24 rows)

Every row uses the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical D4 ID. Unsourced numeric values are *(illustrative)* / *(assumption)*; regulatory values cite `[Ref n]`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLD-FN-001` | SYS.2 | On E2E-valid `AdbShadingMask` the ECU shall energise only unshaded matrix segments, keeping the cut-off and required Class C illumination, and shall mirror the mask symmetry with `ECU-BD-HLD-R`. | Prevent glare and asymmetric road illumination | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, `UC-BD-03`, [Ref 1] | Optics bench plus left-right symmetry HIL | `UC-HLD-02` |
| `REQ-HLD-FN-002` | SWE.1 | The ECU shall enforce UN R48 AFS activation predicates for V, E, W and T signals from protected vehicle inputs, defaulting to Class C whenever no other passing-beam class predicate holds. | Normative automatic AFS operation without discomfort or glare | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, [Ref 1 para. 6.22.7.4.1–6.22.7.4.5], [Ref 3 Annex 10] | Signal-matrix HIL and type-approval test-drive rehearsal | `UC-HLD-03` |
| `REQ-HLD-FN-003` | SWE.1 | Manual main-beam switching and deactivation of automatic adaptation shall be by a simple, immediate driver operation without sub-menus, and the driver shall be able to set neutral AFS state and return to automatic operation. | Normative manual override and neutral-state access | ASIL B *(illustrative)* / P0 | `REQ-BODY-EXT-011`, [Ref 1 para. 6.22.7.1.3, 6.22.7.5] | HMI stalk HIL and driver test | `UC-HLD-01`, `UC-HLD-03` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLD-PT-001` | SYS.2 | ADB shading commands shall be cyclohexic at 20 ms *(illustrative)* with E2E Profile 2 CRC, counter and Data-ID verification on every cycle, and timeout fallback to compliant low beam within 100 ms *(illustrative)*. | Fresh, deterministic shading with bounded loss reaction | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, [Ref 7], `REQ-BD-PT-002` | Bus trace plus counter-skip and CRC injection | `UC-HLD-02` |
| `REQ-HLD-PT-002` | SYS.2 | Automatic dipped beam shall switch ON within 2 s when ambient illuminance falls below 1,000 lx and switch OFF between 5 s and 300 s above 7,000 lx; adaptive main beam shall switch OFF above 7,000 lx. | Normative UN R48 activation timing calibration | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, [Ref 1 Annex 13, para. 6.22.9.4.1.3], [Ref 2 Annex 13] | Lux-chamber stepped illuminance test | `UC-HLD-01`, `UC-HLD-05` |
| `REQ-HLD-PT-003` | SWE.2 | DRL and turn PWM outputs shall run at 400 Hz *(illustrative)* with 1.5 Hz *(illustrative)* flash cadence; matrix constant-current update latency from RTE runnable to driver register shall be under 5 ms *(illustrative)*. | Flicker-free LED actuation and bounded phase lag | QM / ASIL B *(illustrative)* / P2 | `REQ-BODY-EXT-011`, [Ref 3 para. 5.11.2] | Oscilloscope and optical flicker measurement | `UC-HLD-04`, `UC-HLD-02` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLD-SF-001` | SYS.1 | Safety Goal: preserve legally required exterior front illumination and prevent glare to other road users under single-point faults in the left headlamp path, reaching a compliant passing-beam or off safe state within FTTI under 200 ms *(illustrative)*. | HARA-derived item safety goal for visibility and anti-glare | ASIL B *(illustrative)* / P0 | `REQ-BODY-EXT-011`, `REQ-BD-SF-001`, [Ref 4 clause 6.4.2.2], [Ref 1 para. 6.22.9.3.3] | HARA, FTA, FMEDA plus fault-injection bench | `UC-HLD-01`, `UC-HLD-02`, `UC-HLD-06` |
| `REQ-HLD-SF-002` | SYS.2 | TSR: any E2E mismatch, SecOC failure, segment open/short, loss of thermal ADC, watchdog expiry or leveling plausibility fault shall disable ADB and command the compliant Class C default; if Class C itself is faulty, all affected light sources shall stop emitting light together. | Deterministic safe-state transition; UN R123 failure photometry | ASIL B *(illustrative)* / P0 | `REQ-BD-SF-002`, [Ref 3 para. 5.7.2, 5.7.3], [Ref 4] | Fault injection on bus, current sense and ADC | `UC-HLD-02`, `UC-HLD-06` |
| `REQ-HLD-SF-003` | SWE.1 | SSR: safety-relevant light enables shall use dual-inverted storage with independent compare, E2E state-machine gating and Dem reporting; ASIL B runnables shall be temporally and spatially partitioned from QM welcome/choreography runnables for freedom from interference. | Independence and FFI per ISO 26262 Part 6 practice | ASIL B *(illustrative)* / P0 | `REQ-BD-SF-003`, [Ref 5 clause 6.4.1–6.4.4], [Ref 7] | Unit fault injection plus OS timing partition test | `UC-HLD-06`, `UC-HLD-07` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLD-SE-001` | SYS.2 | `AdbShadingMask`, `AfsControlSignal` and `LampCmd` CAN FD I-PDUs shall carry AUTOSAR SecOC freshness counter and MAC via PduR/CSM; invalid MAC or replay shall be rejected and logged without altering lamp state. | Prevent forged glare or blackout commands | Security-critical / P0 | `REQ-BD-SE-002`, `REQ-BODY-SYS-021`, [Ref 6] | SecOC MAC corruption and replay HIL | `UC-HLD-02`, `UC-HLD-03` |
| `REQ-HLD-SE-002` | SWE.1 | `0x2E` writes to lux hysteresis, leveling offsets and matrix calibration, plus `0x31` calibration routines, shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM-backed storage with anti-rollback counter. | Align with UDS access control and UN R156 SUMS | Security-critical / P1 | `REQ-BD-SE-003`, `REQ-BODY-SYS-028`, [Ref 8] | Negative-response and rollback test | `UC-HLD-07` |
| `REQ-HLD-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation, unexpected SOME/IP-SD service offers and LIN NAD spoofing, and forward security events to `ECU-SY-SEC` without exposing key material. | Bound diagnostic and service attack surface | Security-critical / P1 | `REQ-BD-SE-004`, `REQ-BODY-SYS-028` | Fuzz test on DoIP, SOME/IP-SD and LIN NAD | `UC-HLD-07` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLD-DI-001` | SYS.2 | The ECU shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*, and UDSonLIN `0x3C`/`0x3D` for the matrix driver responder. | Common EOL and service diagnostic baseline | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002`, [Ref 8] | UDS conformance and UDSonLIN multi-frame test | `UC-HLD-07` |
| `REQ-HLD-DI-002` | SWE.1 | On any lamp fault the ECU shall store a DTC with snapshot of battery voltage, driver junction temperature, per-segment current bitmap and last valid `AdbShadingMask` *(illustrative)*, and activate the non-flashing AFS failure tell-tale. | Field root cause and regulatory failure indication | ASIL B *(illustrative)* / P1 | `REQ-BD-DI-003`, [Ref 1 para. 6.22.8.2] | Fault injection plus DTC snapshot and tell-tale check | `UC-HLD-06`, `UC-HLD-07` |
| `REQ-HLD-DI-003` | SWE.3 | `0x31` RoutineControl shall cover matrix segment open/short test, leveling end-of-range learn and auto-lux hysteresis learn, storing pass/fail plus checksum in NVM; unsafe routines are inhibited when vehicle speed exceeds 5 km/h *(illustrative)*. | Traceable EOL calibration with road-safety interlock | ASIL B *(illustrative)* / P1 | `REQ-BD-DI-004`, [Ref 8] | EOL HIL plus speed-inhibit test | `UC-HLD-07` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLD-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` *(assumption)* and set segment count, AFS class enable mask and ADB availability; invalid CRC defaults to Class C low beam. | One binary family across variants | QM / ASIL B *(illustrative)* / P1 | `REQ-BD-CF-001`, `REQ-BODY-SYS-028` | Variant matrix HIL plus NVM CRC corruption | `UC-HLD-07` |
| `REQ-HLD-CF-002` | SWE.2 | Market coding shall select UN R48/R123 activation predicates or FMVSS market policy without modifying safety mechanism source code; LDF NADs and CAN FD I-PDU IDs shall be variant-generated. | Regulatory compliance by data, not forks | ASIL B *(illustrative)* / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-003`, [Ref 1, Ref 3] | Market-variant regulatory bench plus LDF check | `UC-HLD-03`, `UC-HLD-05` |
| `REQ-HLD-CF-003` | SWE.3 | Thermal derate curve, eFuse trip threshold, lux hysteresis and leveling limits shall be CRC-protected calibration sets with independent default-to-safe values on invalid NVM. | Deterministic behaviour under corrupt calibration | ASIL B *(illustrative)* / P1 | `REQ-BD-CF-004`, `REQ-BD-EN-003` | Calibration-corruption fault injection | `UC-HLD-06` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLD-IF-001` | SYS.2 | `AdbShadingMask`, `AfsControlSignal`, `VehicleSpeed`, `AmbientLux`, `SteerAngle` and `LevelingCmd` shall arrive over CAN FD via `ZCU-FL` with little-endian byte order, AUTOSAR E2E Profile 2 (CRC, counter, Data-ID) and SecOC MAC on shading commands *(illustrative)*. | Protected deterministic zone command transport | ASIL B *(illustrative)* / P1 | `REQ-BD-IF-001`, `REQ-BD-SE-002`, [Ref 6, Ref 7] | Bus trace plus E2E/SecOC fault injection | `UC-HLD-02`, `UC-HLD-03` |
| `REQ-HLD-IF-002` | SWE.2 | The local LIN 2.2A / ISO 17987 channel to the matrix driver responder shall use 19.2 kbit/s *(illustrative)*, 8-byte frames with checksum plus payload counter, unique NAD and UDSonLIN `0x3C`/`0x3D` transport. | Low-cost deterministic LED actuator bus | ASIL B *(illustrative)* / P2 | `REQ-BD-IF-003`, `REQ-BD-PT-003`, [Ref 6] | LIN schedule timing and checksum injection | `UC-HLD-02`, `UC-HLD-07` |
| `REQ-HLD-IF-003` | SWE.1 | The ECU shall publish `LampFaultBitmap`, `AfsModeState`, `AdbActive` and `TellTaleReq` to `ECU-BD-LCM` and `HPC-CENTRAL` over E2E-protected CAN FD / SOME-IP gateway, including a 100 ms *(illustrative)* heartbeat; loss of heartbeat shall not assert a new shading command. | Closed-loop status without stale-command hazards | ASIL B *(illustrative)* / P1 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Gateway SiL heartbeat-loss test | `UC-HLD-02`, `UC-HLD-06` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLD-EN-001` | HWE | Electronics shall survive ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start and -14 V / 60 s reverse polarity; LV 124 Part I electrical tests and CISPR 25 / ISO 11452 / UN R10 EMC qualification apply separately. | 12 V vehicle electrical and EMC stress survival | QM / ASIL B availability / P0 | `REQ-BD-EN-001`, `REQ-BD-EN-002`, [Ref 10] | ISO 16750-2 bench plus EMC chamber | `UC-HLD-06` |
| `REQ-HLD-EN-002` | HWE | Matrix driver shall derate per-segment constant current on junction-temperature rise and fall back to compliant Class C low beam before thermal shutdown; hardware comparator shall cut outputs on overcurrent without MCU intervention *(threshold illustrative)*. | Prevent LED damage and legal lighting loss | ASIL B *(illustrative)* / P1 | `REQ-BD-EN-003`, `REQ-BD-SF-004` | Thermal chamber plus short-circuit bench | `UC-HLD-06` |
| `REQ-HLD-EN-003` | SYS.2 | During cold-crank dip the ZCU shall retain compliant exterior lighting while shedding seats, blower, ambient and sunroof first; on rail recovery the ECU shall resync matrix calibration state before re-enabling ADB *(assumption)*. | Preserve visibility while protecting start capability | ASIL B *(illustrative)* / P0 | `REQ-BD-EN-004`, `REQ-BODY-SYS-029`, [Ref 10] | Crank-profile HIL with low-voltage recovery | `UC-HLD-06` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Development chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | ID | Work product / design statement | Paired test artifact | Verification focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-HLD-001` | Legal front lighting, anti-glare and visibility intent across variants and markets | `ATP-HLD-001` (Acceptance Test Plan) | Regulatory compliance, customer visibility and glare acceptance | `REQ-BODY-EXT-011`, `REQ-BD-FN-003`, [Ref 1] | **Status**: Approved |
| `SYS.1` | `SYS1-HLD-001` | Vehicle safety goal: preserve legal front illumination and prevent glare under single-point faults, ASIL B *(illustrative)*, FTTI under 200 ms *(illustrative)* | `ATP-HLD-002` (Safety Acceptance Plan) | HARA, FTA, FMEDA, type-approval test drive | `REQ-HLD-SF-001`, [Ref 1, Ref 4] | **Status**: Approved |
| `SYS.2` | `SYS2-HLD-001` | Allocation to `ZCU-FL`, `HPC-ADAS` producer, `ECU-BD-HLD-R` mirror, TSR and safe state | `STP-HLD-001` (System Integration Test Plan) | Bus fault injection, peer failover, timing budget | `REQ-HLD-SF-002`, `REQ-HLD-PT-001` | **Status**: Approved |
| `HWE` | `HWE-HLD-001` | LED matrix driver ASIC, constant-current channels, thermal sensor, eFuse, LIN transceiver, HSI | `STP-HLD-002` (Hardware Integration Test Plan) | ISO 16750-2, thermal derate curve, short circuit, EMC | `REQ-HLD-EN-001`, `REQ-HLD-EN-002` | **Status**: Approved |
| `SWE.1` | `SWE1-HLD-001` | Software requirements and SSR: AFS predicates, E2E/SecOC gating, dual-inverted enables, Dem reporting | `ITP-HLD-001` (Software Requirements Verification / SW Integration Plan) | Requirements review, E2E state-machine checks, FFI | `REQ-HLD-FN-002`, `REQ-HLD-SF-003`, [Ref 5] | **Status**: Approved |
| `SWE.2` | `SWE2-HLD-001` | AUTOSAR CP SWC partition, RTE/VFB ports, OS tasks, scheduling and calibration interfaces | `ITP-HLD-002` (Software Integration Test Plan) | Timing partition test, RTE integration, bus trace | `REQ-HLD-IF-001`, `REQ-HLD-IF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-HLD-001` | Module detailed design: runnables, state machines, debounce/hysteresis, return codes, limp-home | `UTP-HLD-001` (Unit Test Plan) | Branch/MC/DC coverage, fault injection, boundary values | `REQ-HLD-PT-002`, `REQ-HLD-DI-003` | **Status**: Approved |
| `SWE.4` | `SWE4-HLD-001` | MISRA C:2025 / CERT C code constructs: static allocation, bounded loops, dual-inverted safety storage, E2E guard before actuation | `UTP-HLD-002` (Unit Verification Report) | Static analysis, compiler checks, unit fault injection | `REQ-HLD-SF-003`, [Ref 5] | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

Plain-code tool references only: `specify`, `spec-kit-v-model` v0.7.2, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `Implements`-directive guard.

| Artifact ID | Content | Gate / bidirectional link | Verification | Status |
|---|---|---|---|---|
| `HAZ-HLD-001` | HARA, FTA, FMEDA for glare, darkness, asymmetric shading and thermal runaway | Feeds `SYS1-HLD-001` Safety Goal and `SYS2-HLD-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `SYS-HLD-001` | System requirements and technical safety concept for `ECU-BD-HLD-L` | Traces `DOM-HLD-001` → `HWE-HLD-001` / `SWE1-HLD-001` | System review plus `STP-HLD-001` | **Status**: Approved |
| `ARCH-HLD-001` | AUTOSAR CP SWC architecture and HSI | Realises `SWE2-HLD-001` | `ITP-HLD-002` | **Status**: Approved |
| `MOD-HLD-001`..`004` | Module design per SWC in Section 6 | Realises `SWE3-HLD-001` | `UTP-HLD-001` | **Status**: Approved |
| `TRACE-HLD-001` | Bidirectional traceability matrix DOM ↔ SYS.1 ↔ SYS.2 ↔ HWE ↔ SWE.1..SWE.4 | Covers all 24 requirement rows and all 8 paired test plans | Coverage check at every gate | **Status**: Approved |

### 4.3 Functional / safety / non-functional chain summary

| Chain | Level progression | Verification anchor |
|---|---|---|
| Functional / algorithmic | `SYS.1` beam availability → `SYS.2` AFS/ADB command arbitration → `SWE.1` V/E/W/T predicates and shading mask → `SWE.3` runnable state machines → `SWE.4` guarded mask application | `ATP-HLD-001`, `ITP-HLD-001`, `UTP-HLD-001` |
| Safety (ISO 26262) | `SYS.1` Safety Goal ASIL B → `SYS.2` TSR and FTTI under 200 ms *(illustrative)* → `SWE.1` SSR dual-inverted enable → `SWE.3` comparator and E2E state machine → `SWE.4` defensive guards | `ATP-HLD-002`, `HAZ-HLD-001`, `UTP-HLD-002` |
| Non-functional / interface | `SYS.1` UN R48 timing → `SYS.2` CAN FD/LIN E2E + SecOC → `SWE.1` 20 ms / 100 ms budgets *(illustrative)* → `SWE.3` bounded loops and static buffers → `SWE.4` MISRA checks | `STP-HLD-001`, `ITP-HLD-002` |
| Hardware and domain | `DOM` regulatory lighting → `SYS.1` market predicates → `SYS.2` `ZCU-FL` placement G2+G4 → `HWE` driver/eFuse/thermal HSI | `STP-HLD-002`, [Ref 1, Ref 3, Ref 10] |

---

## 5. ECU-Level Architecture and Working Views

### Diagram 1 — Block architecture (DOM / SYS.2 / HWE)

Traces `SYS1-HLD-001`, `SYS2-HLD-001`, `HWE-HLD-001` and `REQ-HLD-IF-001`.

```mermaid
flowchart TD
  subgraph G3["G3 producers"]
    ADAS["HPC-ADAS ADB shading and AFS predicates"]
    CENT["HPC-CENTRAL power mode coding and OTA"]
    RLS["ECU-BD-RLS ambient lux and wiper state"]
    COL["ECU-BD-COL manual stalk override"]
  end
  subgraph ZFL["G2 ZCU-FL zone and G4 peer"]
    CANFD["CAN FD zone access E2E Profile 2 and SecOC"]
    SWC1["SWC-BD-ADB-BEAN command decoder"]
    SWC2["SWC-BD-LED-CURR current and thermal control"]
    SWC3["SWC-BD-DRL-LEVEL DRL turn and leveling"]
    SWC4["SWC-BD-FAULT-DIAG limp-home and diagnostics"]
    RTE["AUTOSAR RTE VFB and OS scheduling"]
    LIN["LIN commander channel and UDSonLIN"]
    SAFE["Hardware overcurrent comparator and eFuse cut-off"]
  end
  subgraph LAMP["Front-left lamp hardware"]
    MATRIX["LED matrix segments and constant-current driver"]
    DRL["DRL and turn LED channels"]
    LEV["Leveling servo and position sensor"]
    THERM["NTC thermal sensors and current sense ADC"]
  end
  PEER["G4 ECU-BD-HLD-R and ECU-BD-LCM peer fallback"]
  ADAS --> CANFD
  CENT --> CANFD
  RLS --> CANFD
  COL --> CANFD
  PEER <--> CANFD
  CANFD --> RTE
  RTE --> SWC1
  RTE --> SWC4
  SWC1 --> SWC2
  SWC1 --> SWC3
  SWC4 --> SWC2
  SWC4 --> SWC3
  SWC2 --> LIN
  SWC3 --> LIN
  LIN --> MATRIX
  LIN --> DRL
  LIN --> LEV
  THERM --> SWC2
  THERM --> SWC4
  SWC4 --> SAFE
  SAFE --> MATRIX
  SWC4 --> CANFD
```

### Diagram 2 — Functional decision flow and safe-state branch (FR / ALG)

Realises `REQ-HLD-FN-001`, `REQ-HLD-FN-002`, `REQ-HLD-SF-002` and `REQ-HLD-PT-002`.

```mermaid
flowchart TD
  CMD["Receive AdbShadingMask AfsSignal Lux Speed Steer"] --> E2E{"E2E CRC counter Data-ID and SecOC valid"}
  E2E -->|"Invalid"| LIMP["Disable ADB and command compliant Class C low beam"]
  E2E -->|"Valid"| PRED{"UN R48 class predicates satisfied"}
  PRED -->|"No"| CLC["Select Class C default passing beam"]
  PRED -->|"Yes"| MODE["Select V E W T or AHB shading from predicates"]
  MODE --> THERM{"Thermal current or leveling plausibility OK"}
  THERM -->|"No"| DERATE["Derate matrix current then fall back to Class C"]
  THERM -->|"Yes"| APPLY["Apply symmetric bean mask and constant-current setpoints"]
  APPLY --> FB["Read segment current NTC and leveling feedback"]
  FB --> CONF{"Two consecutive frames confirm commanded state"}
  CONF -->|"No"| DIAG["Report Dem DTC snapshot and assert AFS tell-tale"]
  CONF -->|"Yes"| PUB["Publish LampFaultBitmap AfsModeState AdbActive"]
  LIMP --> DIAG
  DERATE --> DIAG
  CLC --> PUB
  DIAG --> PUB
```

### Diagram 3 — Interaction sequence: ADB shading and command-loss fallback (SYS.2 / SWE.2)

Realises `REQ-HLD-PT-001`, `REQ-HLD-SE-001`, `REQ-HLD-SF-002`.

```mermaid
sequenceDiagram
  participant ADAS as HPC-ADAS shading planner
  participant ZCU as ZCU-FL CAN FD gateway
  participant DEC as SWC-BD-ADB-BEAN
  participant DRV as SWC-BD-LED-CURR
  participant DIAG as SWC-BD-FAULT-DIAG
  participant LIN as Matrix driver responder
  ADAS->>ZCU: AdbShadingMask Profile 2 CRC counter SecOC MAC
  ZCU->>ZCU: Verify SecOC and route protected I-PDU
  ZCU->>DEC: RTE command with E2E check status
  DEC->>DEC: Check counter delta Data-ID and UN R48 predicates
  alt E2E and predicates valid
    DEC->>DRV: Segment mask and current limits
    DRV->>LIN: Scheduled matrix setpoint frames
    LIN-->>DRV: Segment current bitmap and NTC temperature
    DRV-->>DEC: Confirmation over two frames
    DEC->>ZCU: AfsModeState AdbActive LampFaultBitmap
  else Counter jump or MAC failure or 100 ms timeout
    DEC->>DIAG: Report lost communication and ADB inhibit
    DIAG->>DRV: Force compliant Class C low beam
    DIAG->>ZCU: Non-flashing AFS failure tell-tale request
    ZCU->>ADAS: ADB unavailable status
  end
```

### Diagram 4 — Operational state machine (SWE.3)

Realises `REQ-HLD-EN-003`, `REQ-HLD-SF-002`, `REQ-HLD-PT-002` and `[Ref 1]`.

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "INIT_AND_SELFTEST" as INIT
  state "CLASS_C_LOW_BEAM" as CLASS_C
  state "AFS_AUTO_ACTIVE" as AFS_AUTO
  state "ADB_SHADING_ACTIVE" as ADB
  state "THERMAL_DERATE" as DERATE
  state "LIMP_HOME_SAFE" as LIMP
  state "SERVICE_CALIBRATION" as SERVICE
  [*] --> SLEEP
  SLEEP --> INIT: Wake qualified and signed boot verified
  INIT --> CLASS_C: Predrive segment and ADC check passed
  INIT --> LIMP: Predrive fault or invalid coding
  CLASS_C --> AFS_AUTO: UN R48 predicates valid and AFS enabled
  CLASS_C --> ADB: ADB enabled and protected shading valid
  AFS_AUTO --> ADB: Glaring vehicle detected and E2E valid
  ADB --> AFS_AUTO: Object cleared or ambient above 7000 lx
  ADB --> CLASS_C: Manual neutral state or command timeout
  AFS_AUTO --> CLASS_C: Class C predicate or manual low beam
  ADB --> DERATE: Junction temperature or current limit exceeded
  DERATE --> ADB: Temperature recovered and current nominal
  DERATE --> CLASS_C: Derate exhausted
  CLASS_C --> LIMP: E2E SecOC thermal ADC or leveling fault
  ADB --> LIMP: Asymmetric shading or peer disagreement
  LIMP --> CLASS_C: Fault cleared and diagnostic reset
  CLASS_C --> SERVICE: Tester present and speed under 5 km/h
  SERVICE --> CLASS_C: Routine complete and CRC stored
  SERVICE --> LIMP: Calibration CRC invalid
  CLASS_C --> SLEEP: IG off and sleep delay elapsed
```

### 5.1 Cross-domain signal and service contract

All cycles, timeouts, byte orders and thresholds are *(illustrative)* / *(assumption)* unless a reference is given.

| Signal / service | Producer → consumer | Transport and protection | Cycle / timeout | Safe default |
|---|---|---|---|---|
| `AdbShadingMask` | `HPC-ADAS` → `ZCU-FL` → `ECU-BD-HLD-L` | CAN FD, E2E Profile 2, SecOC MAC *[Ref 6, Ref 7]* | 20 ms / 100 ms | Compliant Class C low beam |
| `AfsControlSignal` (V/E/W/T) | `HPC-ADAS` / `ECU-BD-RLS` → `ECU-BD-HLD-L` | CAN FD E2E Profile 2 | 20 ms / 100 ms | Class C neutral state *[Ref 1, Ref 3]* |
| `AmbientLux`, `WiperActive`, `VehicleSpeed`, `SteerAngle` | `ECU-BD-RLS`, `ECU-CH-ESC`, `ZCU-FL` | CAN FD / LIN, E2E or checksum + counter | 20–50 ms / 150 ms | Hold predicate false → Class C |
| `LevelingCmd` | `HPC-ADAS` / `ECU-BD-HLD-LCM` → `ECU-BD-HLD-L` | CAN FD E2E Profile 2 | 50 ms / 200 ms | Nominal leveling held, ADB disabled on implausible feedback |
| `MatrixSetpoint`, `DrlTurnCmd` | `ECU-BD-HLD-L` → LIN matrix responder | LIN 2.2A / ISO 17987, 19.2 kbit/s, checksum + payload counter | 20 ms / 150 ms | Responder hardware default low beam |
| `LampFaultBitmap`, `AfsModeState`, `AdbActive`, `TellTaleReq` | `ECU-BD-HLD-L` → `ECU-BD-LCM` / `HPC-CENTRAL` | CAN FD E2E Profile 2, SOME/IP via zone gateway | 100 ms / 300 ms | Report fault, non-flashing AFS tell-tale *[Ref 1]* |
| `ShedCommand`, `EFuseTrip` | `ECU-EN-PWR` / `ECU-EN-EFUSE` → `ZCU-FL` | CAN FD E2E + hardware eFuse group | Event / 100 ms | Keep compliant exterior lighting |
| UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` | `ECU-SY-DCM` → `ZCU-FL` and LIN NAD | DoIP + `0x27`/`0x29` gate, UDSonLIN `0x3C`/`0x3D` *[Ref 8]* | P2 50 ms, P2* 5000 ms, S3 5000 ms *(standard)* | Deny writes, preserve Class C safe state |

### 5.2 Scheduling and resource budget

| OS task / runnable | Period *(illustrative)* | Priority | ASIL partition | WCET budget *(illustrative)* | SWC owner |
|---|---|---|---|---|---|
| `10ms_SafetyInput` (E2E/SecOC status, current/thermal ADC) | 10 ms | Highest | ASIL B | 1.2 ms | `SWC-BD-ADB-BEAN`, `SWC-BD-FAULT-DIAG` |
| `20ms_BeamMatrix` (mask arbitration, current setpoints) | 20 ms | High | ASIL B | 2.5 ms | `SWC-BD-ADB-BEAN`, `SWC-BD-LED-CURR` |
| `20ms_LinMatrixTx` (LIN schedule slot) | 20 ms | High | ASIL B | 1.0 ms | `SWC-BD-LED-CURR`, `SWC-BD-DRL-LEVEL` |
| `50ms_LightingAndLeveling` (DRL/turn cadence, leveling) | 50 ms | Medium | ASIL B / QM | 1.5 ms | `SWC-BD-DRL-LEVEL` |
| `100ms_DiagAndPublish` (Dem, UDS, status PDU) | 100 ms | Low | QM / ASIL B monitor | 2.0 ms | `SWC-BD-FAULT-DIAG` |
| Background (NVM, calibration CRC, welcome ramp) | Event | Lowest | QM | 3.0 ms | `SWC-BD-FAULT-DIAG` |

Flash/RAM budget: 96 KB flash and 24 KB RAM *(illustrative)* within the `ZCU-FL` ASIL B partition; static allocation only, no heap.

---

## 6. Per-SWC Detailed Design

Four SWCs implement the domain 04 canonical set (`SWC-BD-ADB-BEAN`, `SWC-BD-THERM-DERATE`, `SWC-BD-DRL-TURN`, `SWC-BD-LEVELING`) consolidated with the dossier's fault/diagnostics supervisor *(assumption)*: `SWC-BD-ADB-BEAN`, `SWC-BD-LED-CURR`, `SWC-BD-DRL-LEVEL`, `SWC-BD-FAULT-DIAG`. All cycles, thresholds, currents, segment counts and DTC/DID/RID numbers in Section 6 are *(illustrative)* / *(assumption)* unless explicitly tied to a numbered reference.

### 6.1 `SWC-BD-ADB-BEAN` — Beam Matrix and AFS/AHB Command Decoder

**Role / ASIL:** ASIL B *(illustrative)*. Decodes `AdbShadingMask` and V/E/W/T AFS predicates, enforces UN R48 activation gates, checks E2E Profile 2 state machine and SecOC status, arbitrates left/right symmetry, and emits a safe segment bitmap.

| Port / I/O | Direction | Type / unit | Cycle / protection |
|---|---|---|---|
| `AdbShadingMask` | In | 32-bit segment bitmap + 8-bit intensity *(illustrative)* | 20 ms, E2E Profile 2 + SecOC *[Ref 6, Ref 7]* |
| `AfsControlSignal`, `AmbientLux`, `VehicleSpeed`, `SteerAngle`, `WiperActive` | In | V/E/W/T flags, lx, km/h, deg, bool | 20–50 ms, E2E Profile 2 |
| `PeerShadingState` | In | Left/right symmetry token *(illustrative)* | 20 ms, E2E Profile 2 |
| `SegmentCmd`, `AfsModeState`, `AdbActive` | Out | Per-segment enable + class enum | 20 ms, RTE/VFB |
| `DecoderFault` | Out | Dem event + reason enum | Event |

**Scheduling / calibration:** `20ms_BeamMatrix` runnable, WCET 2.5 ms *(illustrative)*. Calibration: lux hysteresis band 100 lx *(illustrative)*, V-speed 60/50 km/h, E-speed 60/110 km/h and E1/E2/E3 100/90/80 km/h, W-wiper 120 s, T-radius 500 m and 100× mounting height *[Ref 1]*; all stored in CRC-protected NVM with default-to-Class-C values.

**Failure modes and DTC/UDS:** Counter jump, CRC mismatch, SecOC MAC fail, stale mask > 100 ms *(illustrative)*, asymmetric peer mask, impossible V/E/W/T combination → ADB inhibit + Class C; `B2212-01` E2E/lost communication, `B2212-02` AFS predicate violation, `U0140` lost bus communication *(illustrative)*; readable via `0x19` with `0x22` DID `0xF19A` last mask snapshot *(illustrative)*.

#### Diagram 5 — `SWC-BD-ADB-BEAN` block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Protected inputs"]
    MASK["AdbShadingMask E2E and SecOC"]
    VEH["V E W T speed lux wiper steer"]
    PEER["PeerShadingState symmetry token"]
  end
  subgraph SWC["SWC-BD-ADB-BEAN ASIL B"]
    E2E["E2E Profile 2 state machine"]
    PRED["UN R48 predicate evaluator"]
    SYM["Left-right symmetry arbiter"]
    MUX["Safe segment mask MUX"]
    MON["Decoder monitor and Dem reporter"]
  end
  subgraph OUT["RTE outputs"]
    SEG["SegmentCmd to SWC-BD-LED-CURR"]
    MODE["AfsModeState and AdbActive"]
    FLT["DecoderFault to SWC-BD-FAULT-DIAG"]
  end
  MASK --> E2E
  VEH --> PRED
  PEER --> SYM
  E2E --> MUX
  PRED --> MUX
  SYM --> MUX
  MUX --> SEG
  MUX --> MODE
  E2E --> MON
  PRED --> MON
  MON --> FLT
```

#### Diagram 6 — `SWC-BD-ADB-BEAN` decision flowchart (SWE.3)

```mermaid
flowchart TD
  START["20 ms runnable entry"] --> SEC{"SecOC MAC and freshness OK"}
  SEC -->|"No"| SAFE["Inhibit ADB and request Class C"]
  SEC -->|"Yes"| E2E{"E2E CRC counter and Data-ID OK"}
  E2E -->|"No"| SAFE
  E2E -->|"Yes"| AGE{"Message age under 100 ms"}
  AGE -->|"No"| SAFE
  AGE -->|"Yes"| LUX{"Ambient lux under 7000 lx"}
  LUX -->|"No"| SAFE
  LUX -->|"Yes"| PRED{"V E W T predicates and speed valid"}
  PRED -->|"No"| CLC["Class C passing beam"]
  PRED -->|"Yes"| SYM{"Peer mask symmetric"}
  SYM -->|"No"| SAFE
  SYM -->|"Yes"| OUT["Publish shaded segment bitmap"]
  SAFE --> DEM["Report Dem event and tell-tale"]
  CLC --> OUT
```

#### Diagram 7 — `SWC-BD-ADB-BEAN` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant COM as Com and SecOC
  participant RTE as RTE E2E Transformer
  participant DEC as SWC-BD-ADB-BEAN
  participant PEER as ECU-BD-HLD-R
  participant DRV as SWC-BD-LED-CURR
  participant DEM as Dem
  COM->>RTE: Secured AdbShadingMask I-PDU
  RTE->>DEC: E2E_P02Check status and data
  DEC->>PEER: Request symmetry token over CAN FD
  PEER-->>DEC: Right mask digest and counter
  alt Symmetric and predicates valid
    DEC->>DRV: SegmentCmd shaded bitmap
  else Invalid E2E or asymmetric
    DEC->>DEM: Report B2212 event with snapshot
    DEC->>DRV: SegmentCmd Class C safe default
  end
```

#### Diagram 8 — `SWC-BD-ADB-BEAN` state machine (SWE.3)

```mermaid
stateDiagram-v2
  state "WAIT_E2E" as WAIT
  state "CLASS_C_DEFAULT" as CLASS_C
  state "AFS_V_E_W_T" as AFS
  state "ADB_SHADING" as ADB
  state "DECODER_FAULT" as FAULT
  [*] --> WAIT
  WAIT --> CLASS_C: Power-on predrive complete
  CLASS_C --> AFS: E2E valid and V E or W predicate true
  AFS --> ADB: Shading valid and ambient under 7000 lx
  ADB --> AFS: Object cleared
  ADB --> CLASS_C: Manual neutral or timeout
  ADB --> FAULT: E2E SecOC or symmetry failure
  AFS --> FAULT: Predicate contradiction
  FAULT --> CLASS_C: Fault cleared and diagnostic reset
```

### 6.2 `SWC-BD-LED-CURR` — LED Current and Thermal Driver Control

**Role / ASIL:** ASIL B *(illustrative)*; realises the `SWC-BD-THERM-DERATE` role. Converts `SegmentCmd` into constant-current channel setpoints, reads NTC/current-sense ADC, executes derate curves and hands hardware cut-off authority to the independent comparator/eFuse.

| Port / I/O | Direction | Type / unit | Cycle / protection |
|---|---|---|---|
| `SegmentCmd`, `CurrentLimit`, `DerateCurve` | In | Bitmap, mA per segment *(illustrative)*, calibration table | 20 ms, RTE + CRC-calibration gate |
| `SegmentCurrent`, `JunctionTemp`, `SupplyVoltage` | In | mA, degC, V via ADC / LIN responder | 10 ms, ADC plausibility + LIN checksum/counter |
| `MatrixSetpoint`, `DrlTurnSetpoint` | Out | LIN 8-byte frames to driver responder | 20 ms, checksum + payload counter |
| `ThermalState`, `DeratedBitmap`, `LedFault` | Out | Enum, bitmap, Dem event | 20 ms / event |

**Scheduling / calibration:** `10ms_SafetyInput` + `20ms_BeamMatrix`, WCET 2.5 ms *(illustrative)*. Calibration: derate start 105 degC, hard cut 125 degC, nominal per-segment current 350–1000 mA *(illustrative)*, overcurrent comparator threshold and LIN frame timeout 150 ms *(illustrative)*, all CRC-protected.

**Failure modes and DTC/UDS:** Segment open load, segment short, overcurrent, NTC open/short, ADC stuck, thermal overrun, LIN responder no-response → derate then Class C or lamps-off if Class C segment faulty; `B2212-03` LED open/short, `B2212-04` over-temperature derate, `B2212-05` driver overcurrent *(illustrative)*; `0x31` routine `0x0201` segment open/short test, DID `0xF19B` per-segment current and temperature snapshot *(illustrative)*.

#### Diagram 9 — `SWC-BD-LED-CURR` block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph CMD["Command and calibration"]
    SEG["SegmentCmd from ADB decoder"]
    CAL["CRC-checked derate and current table"]
  end
  subgraph SWC["SWC-BD-LED-CURR ASIL B"]
    LIMIT["Per-segment current limiter"]
    THERM["Thermal derate state machine"]
    ADC["ADC plausibility and dual-inverted enable"]
    LINIF["LIN matrix setpoint encoder"]
  end
  subgraph HW["Actuator and protection"]
    DRV["Constant-current LED matrix driver"]
    CMP["Independent overcurrent comparator and eFuse"]
    NTC["NTC and current sense feedback"]
  end
  SEG --> LIMIT
  CAL --> LIMIT
  LIMIT --> THERM
  NTC --> ADC
  ADC --> THERM
  THERM --> LINIF
  THERM --> CMP
  LINIF --> DRV
  CMP --> DRV
  DRV --> NTC
```

#### Diagram 10 — `SWC-BD-LED-CURR` decision flowchart (SWE.3)

```mermaid
flowchart TD
  IN["Receive SegmentCmd and ADC feedback"] --> PL{"ADC and LIN checksum plausibility OK"}
  PL -->|"No"| SAFE["Disable ADB and command Class C safe bitmap"]
  PL -->|"Yes"| TEMP{"Junction temp over 105 degC"}
  TEMP -->|"Yes"| DER["Apply stepwise current derate"]
  TEMP -->|"No"| CUR{"Segment current within calibrated window"}
  CUR -->|"No"| FLT["Classify open or short load and report Dem"]
  CUR -->|"Yes"| EN["Dual-inverted enable compare OK"]
  DER --> HARD{"Junction temp over 125 degC"}
  HARD -->|"Yes"| CUT["Hardware cut-off and lamps off if Class C faulty"]
  HARD -->|"No"| EN
  EN -->|"No"| SAFE
  EN -->|"Yes"| WRITE["Write LIN matrix setpoint frames"]
  FLT --> SAFE
```

#### Diagram 11 — `SWC-BD-LED-CURR` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant DEC as SWC-BD-ADB-BEAN
  participant CUR as SWC-BD-LED-CURR
  participant ADC as ADC and NTC interface
  participant MAT as Matrix driver responder
  participant CMP as Hardware comparator
  DEC->>CUR: SegmentCmd shaded bitmap
  CUR->>ADC: Read segment current and junction temperature
  ADC-->>CUR: Plausible current and NTC values
  alt Thermal within limits
    CUR->>MAT: LIN constant-current setpoints
    MAT-->>CUR: Segment status bitmap over two frames
    CUR-->>DEC: ThermalState nominal and confirmation
  else Thermal above 105 degC
    CUR->>MAT: Derated current setpoints
    CUR-->>DEC: ThermalState derated
  else Above 125 degC or overcurrent
    CUR->>CMP: Assert hardware cut-off path
    CMP->>MAT: Force safe outputs without MCU dependency
    CUR-->>DEC: LedFault and Class C or off request
  end
```

#### Diagram 12 — `SWC-BD-LED-CURR` timing and state view (SWE.3)

```mermaid
stateDiagram-v2
  state "NOMINAL_CURRENT" as NOM
  state "THERMAL_DERATE_STEP1" as D1
  state "THERMAL_DERATE_STEP2" as D2
  state "CLASS_C_ONLY" as CLC
  state "HARDWARE_CUTOFF" as OFF
  [*] --> NOM
  NOM --> D1: Junction above 105 degC
  D1 --> D2: Junction above 115 degC
  D2 --> OFF: Junction above 125 degC
  D2 --> D1: Junction below 110 degC
  D1 --> NOM: Junction below 100 degC
  NOM --> CLC: Segment open or short outside Class C
  CLC --> NOM: Fault cleared and retest passed
  OFF --> CLC: Overcurrent cleared and eFuse reset
```

### 6.3 `SWC-BD-DRL-LEVEL` — DRL / Turn Actuation and Headlamp Levelling

**Role / ASIL:** QM for comfort DRL choreography, ASIL B *(illustrative)* for turn/hazard signalling and leveling plausibility. Realises the `SWC-BD-DRL-TURN` and `SWC-BD-LEVELING` roles from the domain 04 canonical list, with low-beam priority arbitration and leveling feedback supervision.

| Port / I/O | Direction | Type / unit | Cycle / protection |
|---|---|---|---|
| `DrlCmd`, `TurnHazardCmd`, `CrashUnlockReq` | In | Bool / enum, crash E2E monitor | Event / 20 ms |
| `LevelingCmd`, `VehicleSpeed`, `LoadSignal` | In | Target angle deg, km/h, load index | 50 ms, E2E Profile 2 |
| `LevelPos`, `LevelMotorCurrent` | In | deg, mA via LIN responder | 50 ms, checksum + counter |
| `DrlTurnSetpoint`, `LevelDriveCmd` | Out | PWM / LIN frames | 20–50 ms |
| `LevelFault`, `TurnFault` | Out | Dem events | Event |

**Scheduling / calibration:** `50ms_LightingAndLeveling`, WCET 1.5 ms *(illustrative)*. Calibration: DRL dim ratio 20–100 % *(illustrative)*, flash cadence 1.5 Hz with 50 % duty *(illustrative)*, leveling travel limits and end-of-range learn offsets stored in CRC-protected NVM via `0x31` routine `0x0202` *(illustrative)*.

**Failure modes and DTC/UDS:** Leveling servo stall, position sensor stuck, end-stop overcurrent, DRL/turn LED open, crash signal stuck-high → hold nominal level, inhibit ADB on leveling implausibility, hazard ON on validated crash only; `B2212-06` leveling fault, `B2212-07` turn/DRL LED fault *(illustrative)*; DID `0xF19C` leveling position and motor current *(illustrative)*.

#### Diagram 13 — `SWC-BD-DRL-LEVEL` block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph CMD["Inputs"]
    STALK["DrlCmd TurnHazardCmd CrashUnlockReq"]
    LEVCAL["LevelingCmd Speed Load and calibration"]
    FB["LevelPos and motor current feedback"]
  end
  subgraph SWC["SWC-BD-DRL-LEVEL ASIL B and QM"]
    ARB["Low-beam and crash priority arbiter"]
    PWM["DRL dim and turn cadence generator"]
    POS["Leveling closed-loop position controller"]
    PL["Stall and plausibility monitor"]
  end
  subgraph OUT["Actuators"]
    DRLHW["DRL and turn LED channels"]
    SERVO["Leveling servo and Hall sensor"]
    DEM["Dem and AFS tell-tale"]
  end
  STALK --> ARB
  ARB --> PWM
  ARB --> POS
  LEVCAL --> POS
  FB --> PL
  PL --> POS
  PWM --> DRLHW
  POS --> SERVO
  PL --> DEM
```

#### Diagram 14 — `SWC-BD-DRL-LEVEL` decision flowchart (SWE.3)

```mermaid
flowchart TD
  START["50 ms lighting and leveling runnable"] --> CRASH{"Validated crash signal"}
  CRASH -->|"Yes"| HAZ["Hazard ON and freeze leveling"]
  CRASH -->|"No"| LB{"Low beam active"}
  LB -->|"Yes"| DIM["DRL dimmed per calibrated ratio"]
  LB -->|"No"| FULL["DRL at programmed daytime level"]
  DIM --> TURN{"Turn or hazard command active"}
  FULL --> TURN
  TURN -->|"Yes"| FLASH["Generate 1.5 Hz bounded flash cadence"]
  TURN -->|"No"| OFFT["Turn channels off"]
  FLASH --> LEV{"LevelPos and motor current plausible"}
  OFFT --> LEV
  LEV -->|"No"| HOLD["Hold nominal level inhibit ADB report Dem"]
  LEV -->|"Yes"| DRIVE["Closed-loop servo to target angle"]
  HAZ --> DEM["Publish status and Dem snapshot"]
  HOLD --> DEM
```

#### Diagram 15 — `SWC-BD-DRL-LEVEL` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant COL as Stalk and crash gateway
  participant ARB as SWC-BD-DRL-LEVEL arbiter
  participant SERVO as Leveling servo responder
  participant DEC as SWC-BD-ADB-BEAN
  participant DEM as Dem
  COL->>ARB: TurnHazardCmd and LevelingCmd E2E valid
  ARB->>ARB: Check crash priority and low beam state
  ARB->>SERVO: Target angle frame with payload counter
  SERVO-->>ARB: LevelPos and motor current
  alt Position tracks target
    ARB-->>DEC: Leveling healthy permission
  else Stall or Hall stuck
    ARB->>DEM: Report B2212-06 with snapshot
    ARB-->>DEC: Inhibit ADB and hold nominal level
  end
```

#### Diagram 16 — `SWC-BD-DRL-LEVEL` state machine (SWE.3)

```mermaid
stateDiagram-v2
  state "DRL_OFF" as OFF
  state "DRL_DIMMED" as DIM
  state "DRL_DAYTIME" as DAY
  state "TURN_ACTIVE" as TURN
  state "LEVEL_TRACKING" as TRACK
  state "LEVEL_FAULT" as LFAULT
  state "CRASH_HAZARD" as HAZ
  [*] --> OFF
  OFF --> DAY: Ignition ON and no low beam
  OFF --> DIM: Low beam active
  DAY --> TURN: Turn or hazard command
  DIM --> TURN: Turn or hazard command
  TURN --> DIM: Cadence end and low beam active
  TURN --> DAY: Cadence end and no low beam
  DAY --> TRACK: LevelingCmd valid
  DIM --> TRACK: LevelingCmd valid
  TRACK --> LFAULT: Servo stall or Hall implausible
  LFAULT --> TRACK: Recovery and end-of-range learn valid
  TRACK --> HAZ: Validated crash signal
  HAZ --> DIM: Crash cleared and reset
```

### 6.4 `SWC-BD-FAULT-DIAG` — Fault, Limp-Home and Diagnostics Supervisor

**Role / ASIL:** ASIL B *(illustrative)* supervisor for safe-state enforcement, non-flashing AFS failure tell-tale and watchdog feeding; QM for UDS/DoIP, NVM and calibration. Owns the authoritative limp-home state that overrides ADB commands from all other SWCs.

| Port / I/O | Direction | Type / unit | Cycle / protection |
|---|---|---|---|
| `DecoderFault`, `LedFault`, `LevelFault`, `TurnFault` | In | Event + reason enum | Event |
| `SupplyVoltage`, `EFuseTrip`, `WdgTrigger` | In | V, bool, watchdog event | 10 ms |
| `SafeStateCmd`, `TellTaleReq`, `FiMInhibit` | Out | Class C / off enum, bool, FiM mask | 10 ms, highest arbitration priority |
| `DTC`, `DID`, `RID` | Out | Dem/FiM/Dcm/NvM interface | UDS services *[Ref 8]* |

**Scheduling / calibration:** `10ms_SafetyInput` safety monitor + `100ms_DiagAndPublish`, WCET 1.2 ms + 2.0 ms *(illustrative)*. Calibration: fault debounce 30 ms *(illustrative)*, command timeout 100 ms *(illustrative)*, crank dip voltage threshold 7.5 V *(illustrative)*, DTC snapshot fields and NVM coding CRC layout via `0x2E`/`0x31` *(illustrative)*.

**Failure modes and DTC/UDS:** Watchdog expiry, DEM/NVM CRC fault, supply undervoltage, eFuse trip, coding invalid, SecOC replay storm, tampered diagnostic write → Class C or off fail-safe, non-flashing AFS tell-tale *[Ref 1]*, security event to `ECU-SY-SEC`; `B2212-00` general AFS failure, `B2212-08` supply/eFuse, `U0140` lost communication, `B2212-09` coding CRC *(illustrative)*; UDS `0x10`, `0x27`, `0x29`, `0x22`, `0x2E`, `0x31`, `0x19`, `0x14`, `0x3E`, `0x28`, `0x85` *[Ref 8]*.

#### Diagram 17 — `SWC-BD-FAULT-DIAG` block architecture (SWE.2)

```mermaid
flowchart LR
  subgraph IN["Fault and power inputs"]
    FAULTS["Decoder Led Level Turn faults"]
    PWR["Supply voltage eFuse watchdog"]
    TESTER["DoIP UDS tester and signed image"]
  end
  subgraph SWC["SWC-BD-FAULT-DIAG ASIL B supervisor plus QM diag"]
    ARB["Highest-priority safe-state arbiter"]
    DEB["Debounce and fault aggregation"]
    WDG["WdgM and independent watchdog supervision"]
    GATE["0x27 0x29 security gate"]
    DEMIF["Dem FiM NvM and Dcm adapter"]
  end
  subgraph OUT["Outputs"]
    SAFE["SafeStateCmd Class C or off"]
    TELL["TellTaleReq non-flashing AFS"]
    SEC["Security event to ECU-SY-SEC"]
  end
  FAULTS --> DEB
  PWR --> WDG
  PWR --> DEB
  TESTER --> GATE
  DEB --> ARB
  WDG --> ARB
  ARB --> SAFE
  ARB --> TELL
  GATE --> DEMIF
  DEB --> DEMIF
  GATE --> SEC
  DEMIF --> SAFE
```

#### Diagram 18 — `SWC-BD-FAULT-DIAG` decision flowchart (SWE.3)

```mermaid
flowchart TD
  START["10 ms safety monitor entry"] --> WD{"Independent watchdog and WdgM OK"}
  WD -->|"No"| LIMP["Assert safe state Class C or off"]
  WD -->|"Yes"| SUP{"Supply above crank threshold and eFuse not tripped"}
  SUP -->|"No"| LIMP
  SUP -->|"Yes"| FLT{"Any debounced ASIL fault"}
  FLT -->|"Yes"| ADBOFF["Inhibit ADB and assert non-flashing AFS tell-tale"]
  FLT -->|"No"| CODING{"Coding and calibration CRC valid"}
  CODING -->|"No"| LIMP
  CODING -->|"Yes"| SEC{"Diagnostic write authenticated"}
  SEC -->|"No"| DENY["Send UDS negative response and log security event"]
  SEC -->|"Yes"| APPLY["Apply write or 0x31 routine with NVM CRC"]
  ADBOFF --> SNAP["Store DTC snapshot and FiM inhibit"]
  LIMP --> SNAP
  DENY --> SNAP
  APPLY --> PUB["Publish heartbeat and status"]
  SNAP --> PUB
```

#### Diagram 19 — `SWC-BD-FAULT-DIAG` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant TST as Authorised DoIP tester
  participant DCM as Dcm and SecOC gateway
  participant DIAG as SWC-BD-FAULT-DIAG
  participant DEM as Dem and FiM
  participant DRV as SWC-BD-LED-CURR
  TST->>DCM: UDS 0x27 seed request and 0x2E coding write
  DCM->>DIAG: Authenticated write request
  alt Authentication and CRC valid
    DIAG->>DEM: Store calibration and clear affected DTC
    DIAG-->>DCM: Positive response
  else Authentication failed
    DIAG->>DEM: Log security event and send negative response
    DIAG->>DRV: Hold Class C safe state
  end
  DRV->>DIAG: Debounced segment fault event
  DIAG->>DEM: Set B2212 DTC with voltage and temperature snapshot
  DIAG->>DRV: SafeStateCmd Class C and tell-tale ON
```

#### Diagram 20 — `SWC-BD-FAULT-DIAG` state machine (SWE.3)

```mermaid
stateDiagram-v2
  state "SUPERVISING" as SUP
  state "ADB_INHIBITED" as INH
  state "LIMP_HOME_CLASS_C" as LIMP
  state "LAMPS_OFF_FAIL_SILENT" as OFF
  state "DIAG_SESSION" as DIAG
  [*] --> SUP
  SUP --> INH: Non-ASIL fault or command timeout
  INH --> SUP: Fault healed and reset confirmed
  SUP --> LIMP: ASIL bus thermal leveling or watchdog fault
  INH --> LIMP: Fault escalated
  LIMP --> OFF: Class C segment faulty or eFuse tripped
  OFF --> LIMP: Supply recovered and eFuse reset
  LIMP --> SUP: All faults cleared and diagnostic reset
  SUP --> DIAG: Tester present and authentication granted
  DIAG --> SUP: Session closed and CRC verified
  DIAG --> LIMP: Invalid calibration or security violation
```

### 6.5 SWE.4 code-level design guard (MISRA C:2025 / CERT C)

Safety-critical actuation uses static allocation, bounded loops, explicit initialization and dual-inverted safety storage for the Class C / ADB enable; E2E and SecOC status are checked before any segment register write, and every rejected command raises a Dem event *(illustrative pattern)*.

```c
/* SWE4-HLD-001: defensive segment command guard, MISRA C:2025 / CERT C style */
typedef struct {
    uint32_t mask;
    uint16_t crc;
    uint8_t  counter;
    uint16_t data_id;
} AdbMaskType;

static uint32_t g_enable_primary;   /* 0xA55A5AA5U = enabled */
static uint32_t g_enable_inverse;   /* 0x5AA5A55AU = inverse */

static boolean HLD_IsSafeEnable(void) {
    return ((g_enable_primary == 0xA55A5AA5U) &&
            (g_enable_inverse == 0x5AA5A55AU));
}

static Std_ReturnType HLD_ApplyMask(const AdbMaskType *mask,
                                    E2E_CheckStatusType e2e_status,
                                    boolean secoc_ok) {
    Std_ReturnType ret = E_NOT_OK;
    uint32_t safe_mask = HLD_CLASS_C_DEFAULT_MASK; /* CRC-checked NVM copy */
    if ((mask == NULL_PTR) || (FALSE == HLD_IsSafeEnable())) {
        Dem_ReportErrorStatus(HLD_DEM_CLASS_C_FALLBACK, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if ((E2E_OK == e2e_status) && (TRUE == secoc_ok)) {
        safe_mask = (mask->mask & HLD_SEGMENT_ENABLE_MASK);
    } else {
        Dem_ReportErrorStatus(HLD_DEM_E2E_SECOC_FAIL, DEM_EVENT_STATUS_FAILED);
    }
    /* Bounded fixed-count loop over compiled segment count */
    for (uint8_t i = 0U; i < HLD_SEGMENT_COUNT; ++i) {
        const boolean on = ((safe_mask & (1UL << i)) != 0UL);
        (void)HLD_WriteChannel(i, on);
    }
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated Failure Modes, DTC and UDS Matrix

All DTC hex codes, DID/RID numbers and thresholds are *(illustrative)*. DTC status bits, snapshot records and UDS negative responses follow [Ref 8]; the non-flashing AFS failure tell-tale follows [Ref 1 para. 6.22.8.2].

| DTC *(illustrative)* | Failure mode | Detection | Safe reaction | UDS evidence |
|---|---|---|---|---|
| `B2212-00` | AFS general failure / tell-tale active | Aggregated ASIL fault | Class C or off + non-flashing tell-tale | `0x19 0x02`, `0x22 0xF190` |
| `B2212-01` | ADB E2E / SecOC / timeout | CRC, counter, Data-ID, MAC, 100 ms | Inhibit ADB, Class C | `0x22 0xF19A` last valid mask |
| `B2212-02` | AFS predicate contradiction or peer asymmetry | V/E/W/T evaluator + `PeerShadingState` | Class C neutral state | `0x22 0xF19D` predicate bitmap |
| `B2212-03` | Matrix segment open / short load | Per-segment current window | Isolate segment; Class C if Class C affected, else lamps off | `0x31 0x0201`, `0x22 0xF19B` |
| `B2212-04` | Driver over-temperature derate | NTC + junction model | Derate then Class C before thermal shutdown | `0x22 0xF19B` |
| `B2212-05` | Driver overcurrent / eFuse trip | Hardware comparator + eFuse | Hardware cut-off without MCU | `0x22 0xF191` supply snapshot |
| `B2212-06` | Leveling stall / Hall implausible | Position vs target, motor current | Hold nominal level, inhibit ADB | `0x31 0x0202`, `0x22 0xF19C` |
| `B2212-07` | Turn / DRL LED open or short | Channel current diagnostics | Compliant turn/hazard or isolated channel | `0x22 0xF19C` |
| `B2212-08` | Supply undervoltage / crank dip / watchdog | Voltage monitor + WdgM | Class C retained; ADB inhibited | `0x22 0xF191` |
| `B2212-09` | Coding or calibration CRC invalid | NVM CRC at boot and runtime | Default-to-safe Class C coding | `0x27`/`0x29` gated `0x2E` |
| `U0140` | Lost communication with zone / ADAS | Heartbeat timeout 300 ms *(illustrative)* | Class C, no spurious ADB assertion | `0x19 0x0A` |

UDS services: `0x10` DiagnosticSessionControl, `0x3E` TesterPresent, `0x28` CommunicationControl, `0x85` ControlDTCSetting, `0x22` ReadDataByIdentifier, `0x27` SecurityAccess, `0x29` Authentication, `0x2E` WriteDataByIdentifier, `0x31` RoutineControl, `0x19` ReadDTCInformation, `0x14` ClearDiagnosticInformation *[Ref 8]*. P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*. Gateway routing over DoIP and UDSonLIN `0x3C`/`0x3D` with per-node NAD *[Ref 8]*.

---

## Reality Cross-Check

- **UN R48 activation timing calibration (normative).** The automatic dipped-beam activation timing in UN R48 Annex 13 is a hard calibration anchor: below 1,000 lx the dipped beam must switch ON in **no more than 2 s**; between 1,000 lx and 7,000 lx activation is at manufacturer discretion; above 7,000 lx it must switch OFF in **more than 5 s but no more than 300 s** to avoid flicker at tunnels or tree shade *[Ref 1, Ref 2]*. In addition, adaptive main beam / ADB must be switched OFF when ambient illuminance exceeds **7,000 lx** *[Ref 1 para. 6.22.9.4.1.3]*. A 100 ms *(illustrative)* bus-timeout fallback in this dossier is therefore a local safety reaction, not a replacement for the Annex 13 dwell timers; the lux hysteresis and 5–300 s OFF dwell must be calibrated as separate state-machine timers in `SWC-BD-ADB-BEAN` and verified in a stepped lux chamber.
- **UN R48 AFS activation predicates (normative).** Class C default whenever no other passing-beam class applies (6.22.7.4.1); Class V only with built-up area or fixed road illumination and speed <= 60 km/h, road luminance > 1 cd/m2 and/or horizontal illumination > 10 lx continuously, or speed <= 50 km/h (6.22.7.4.2); Class E only above 60 km/h plus motorway or > 110 km/h, or data sets E1 > 100 km/h, E2 > 90 km/h, E3 > 80 km/h (6.22.7.4.3); Class W only with front fog lamps OFF and wetness detected or wiper continuous/automatic for at least 2 min (6.22.7.4.4); bending T-signal only from steering-lock angle or CG trajectory, forward motion only, cut-off shift limited to 100 times mounting height, and extra lighting units energized only for curvature radius <= 500 m (6.22.7.4.5) *[Ref 1]*. Manual ON/OFF and deactivation of automatic main-beam control must be simple and immediate with no sub-menus (6.22.7.1.3), neutral state and return to automatic operation must always be possible (6.22.7.5), the AFS failure tell-tale is non-flashing (6.22.8.2), and an ADB activation tell-tale is required (6.22.8.3) *[Ref 1]*.
- **UN R123 AFS equipment and fallback reality.** Beam-switching devices must withstand 50,000 operations (5.7.1) and must never remain in an intermediate or undefined state; on failure the system must automatically obtain a passing beam or a photometric state with at most 1.5 lx in zone IIIb and at least 4 lx at a point of segment Emax (5.7.2–5.7.3, Rev.2 Amend.9 text), and must emit a failure signal when a light source or LED module fails (5.9) *[Ref 3]*. Annex 10 requires the AFS description form to declare V/E/W/T signal physical nature, information type, time constants/resolution, normal status under 6.22.7.4 and failure status — i.e. timing calibration is a type-approval deliverable, not an internal tuning choice *[Ref 1, Ref 3]*. Type approval includes a mandatory test drive checking activation, performance and deactivation of all modes, with excess angular movement or flicker contested (5.11.2, 6.22.9.3.2) *[Ref 1, Ref 3]*. Earlier UN R123 01-series text expressed the 5.7.3 failure limits as 1,300 cd in zone IIIb and 3,400 cd at Emax; the homologation baseline must be fixed per market and regulation series *[Ref 3]*.
- **ISO 26262 and AUTOSAR alignment.** ISO 26262-4 clause 6.4.2.2 requires state transitions, fault-handling time interval (FTTI) and emergency operation tolerance time interval (EOTTI) for each safety mechanism enabling the safe state; clause 6.4.1.2 requires stimulus-response specification per operating mode *[Ref 4]*. ISO 26262-6 clause 6.4 requires SSR to address timing constraints, external interfaces and all operating modes including initialization, degraded, testing and flashing *[Ref 5]*. AUTOSAR CP R24-11 places RTE/VFB at the centre, invokes the E2E Transformer from the RTE (Profile 2 checks CRC, sequence counter and Data ID), routes SecOC authentication via PduR and CSM, and reports production errors through Dem with FiM inhibition and NvM storage *[Ref 6, Ref 7, Ref 8, Ref 9]*. The 20 ms cycle, 100 ms timeout, 200 ms FTTI, 105/125 degC derate thresholds, 24–32 segment count, 55 W peak power and all DTC/DID/RID numbers are *(illustrative)* / *(assumption)* pending OEM HARA, thermal design, photometric simulation and diagnostic specification.
- **Contradictions and open calibration ledger.** (1) `ECU-BD-HLD-L` is one logical function in `ZCU-FL`, not a standalone metal ECU; the lamp-side driver is an intelligent actuator with a hardware safe state. (2) AFS/ADB object detection and V/E/W/T predicate fusion sit at G3 on `HPC-ADAS`, so the safety concept must treat lost or forged G3 commands as a credible fault and prove the G2 local fallback within FTTI. (3) Calibration ledger to close before series release: OEM HARA ASIL and FTTI/EOTTI; UN R48 Annex 13 lux thresholds and ON/OFF dwell timers; UN R123 Annex 10 time constants and failure statuses per market; optical simulation of Class C minimum and zone IIIb/Emax failure photometry; segment count and current/thermal derate curves; crank dip rail threshold and load-shed order; CAN FD/LIN schedules, NADs and E2E/SecOC freshness windows; production DTC, DID and RID allocations; leveling end-of-range learn and speed interlock.

---

## References

1. EUR-Lex. [Regulation (EU) 2026/2595 — UN Regulation No. 48, installation of lighting and light-signalling devices, consolidated up to Supplement 3 to the 09 series](https://eur-lex.europa.eu/eli/reg/2026/2595) and [full HTML text](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:42026X2595) (accessed 2026-12-26).
2. UNECE. [Addendum 47 — UN Regulation No. 48, Revision 13, including Annex 13 automatic switching conditions dipped-beam headlamps](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf) and [Rev.14/Amend.4 (AFS and ADB control signals)](https://unece.org/sites/default/files/2024-09/R048r14am4e.pdf) (accessed 2026-12-26).
3. UNECE. [Addendum 122 — UN Regulation No. 123, Revision 2 — Amendment 9, uniform provisions concerning AFS, paragraphs 5.7, 5.9, 5.11.2 and Annex 10](https://unece.org/sites/default/files/2021-12/R123r2am9e.pdf) (accessed 2026-12-26).
4. ISO. [ISO 26262-4:2018 — Road vehicles, functional safety, product development at the system level](https://www.iso.org/standard/68386.html) (accessed 2026-12-26).
5. ISO. [ISO 26262-6:2018 — Road vehicles, functional safety, product development at the software level](https://www.iso.org/standard/68388.html) (accessed 2026-12-26).
6. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
7. AUTOSAR. [AUTOSAR_CP_SWS_E2ELibrary R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) and [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) (accessed 2026-12-26).
8. ISO. [ISO 14229-1:2026 — Unified diagnostic services (UDS) application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-26).
9. AUTOSAR. [AUTOSAR_CP_SWS_RTE R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf) and [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
10. ISO. [ISO 16750-2:2023 — Road vehicles, environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md).

