# ECU-BD-HLD-R ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-hld-r.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-hld-r.md).

# ECU-BD-HLD-R — Right Matrix / Adaptive Headlamp Driver: Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-BD-HLD-R` · **Canonical name:** Adaptive Matrix Headlight ECU — Right · **Domain:** D4 Body, Comfort & Lighting (`ECU-BD-*`)  
**Level chain:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Input provenance:** `WEB-B` (canonical catalogue row) · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Parent:** [book/01d-domain-ecu-vmodel/README.md](../README.md)  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md)

**Conformance intent.** This dossier derives one canonical logical ECU function from the 153-ID catalogue into use cases, all 8 mandatory requirement types, an ASPICE/ISO 26262 V-Model chain with paired test plans, four AUTOSAR Classic software components and their module/coding contracts, DTC/UDS behaviour, and a standards-based reality cross-check. All ASIL, FTTI, cycle times, currents, powers, thresholds, DTC hex values and DID/RID numbers are *(illustrative)* or *(assumption)* unless explicitly tied to a numbered reference in `## References`. Local-only tooling (`specify`, `spec-kit-v-model`, `.opencode/`, `.specify/`, `Task.md`, agent playbook) is referenced only as plain code, never as a link.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-BD-HLD-R` is the **right front adaptive matrix headlamp driver function**: it converts E2E/SecOC-protected AFS and adaptive driving beam (ADB) commands from `HPC-ADAS` and `ECU-BD-LCM` via `ZCU-FR` into per-segment constant-current LED actuation, while preserving a legally compliant dipped beam (Class C) under every fault, command loss, thermal overrun or supply dip. It is a **logical ECU function hosted in `ZCU-FR`**, not a separate metal enclosure; the physical front-right lamp module carries the LED matrix, constant-current driver, NTC sensor and levelling actuator, while the zone MCU runs the safety-relevant SWCs *[Ref 1, Ref 3, Ref 14]*. Left/right symmetry is supervised against peer `ECU-BD-HLD-L` so asymmetric glare cannot persist.

| Property | Value | Basis |
|---|---|---|
| Catalogue row | `ECU-BD-HLD-R`, Adaptive Matrix Headlight ECU — Right, `WEB-B`, `ZCU-FR`, `S32K3 + LED matrix driver`, `CAN FD, LIN`, `ASIL-B`, `ZCU` | [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; [D4 domain](../domains/04-body-comfort-lighting.md) §6 |
| Host / SoC class | `ZCU-FR` zonal MCU; catalogue `S32K3`-class MCU plus multi-channel constant-current LED matrix driver and high-side eFuse channel *(illustrative selection)* | Catalogue SoC class *(illustrative)* |
| Stack | AUTOSAR Classic Platform R24-11: RTE/VFB, Com/PduR/CanIf/LinIf, E2E Transformer Profile 2, SecOC over CAN FD, Dem/FiM/Dcm/NvM/WdgM, UDS + UDSonLIN *[Ref 7, Ref 8, Ref 9, Ref 10]* | Standard-based |
| Safety target | ASIL B *(illustrative pending OEM HARA)*; safe state = compliant Class C low beam or all affected sources off if Class C itself faulty; non-flashing AFS failure tell-tale *[Ref 1]* | [Ref 1, Ref 4, Ref 5] |
| Power envelope | 12 V nominal, ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start, -14 V / 60 s reverse polarity *[Ref 11]*; matrix + DRL + turn peak 55 W, steady low beam 28 W *(illustrative)*; parked quiescent target <100 µA per 12 V ECU *(sourced target)* with driver standby <10 µA *[Ref 13]* | [Ref 11, Ref 13], rest *(illustrative)* |
| Thermal envelope | LED-board ambient -40 to 85 degC; driver junction up to 125 degC, derate from 105 degC, hard cut at 125 degC *(illustrative)*; derate always terminates in compliant low beam before shutdown | *(illustrative)* |
| Timing envelope | ADB shading cyclohexic 20 ms, command-loss fallback under 100 ms, FTTI under 200 ms *(illustrative)*; **UN R48 Annex 13 normative**: dipped beam ON <=2 s below 1,000 lx, OFF >5 s and <=300 s above 7,000 lx; ADB OFF above 7,000 lx *[Ref 1, Ref 2]*; SAE J3069 sudden-appearance adaptation <=2.5 s (~1.1 s typical) *[Ref 15]*; indicator 90 ± 30/min, <=1 s ON, <=1.5 s extinction *[Ref 1]* | [Ref 1, Ref 2, Ref 15], rest *(illustrative)* |

### 1.1 Placement gate decision G1–G5

| Gate | Canonical decision rule | Application to `ECU-BD-HLD-R` |
|---|---|---|
| **G1** | ASIL-D / FTTI under 20 ms / direct fail-safe actuator loop → `EDGE-LOCAL` or `SAFETY-ISLAND` | **Not primary.** Target ASIL B and FTTI under 200 ms *(illustrative)* permit `ZCU-FR` hosting; lamp-side hardware comparator and eFuse cut-off provide the fast local safe path *(assumption)*. |
| **G2** | Regional I/O, power distribution, local actuation, high channel count → `ZCU-<POS>` | **Governing gate.** Front-right lamp connector, CAN FD zone access, LIN matrix driver channel, eFuse group and thermal ADC reside in `ZCU-FR`. |
| **G3** | Fusion, optimisation, graphics, OTA orchestration → `HPC-*` | **Client only.** ADB shading planning and V/E/W/T predicate fusion run on `HPC-ADAS`; power mode, coding and OTA campaigns run on `HPC-CENTRAL`. |
| **G4** | Redundancy, portability, failover → `SHARED` | **Active.** Peer `ECU-BD-HLD-L` mirrors `PeerShadingState` for left/right symmetry; `ZCU-FL` / `ECU-BD-LCM` can assert symmetric Class C fallback on `ZCU-FR` heartbeat loss *(assumption)*. |
| **G5** | Certified supplier black box → retain `EDGE-LOCAL` | **Not used** for functional partitioning. The LED matrix driver is an intelligent actuator with documented HSI and hardware safe state. |

**Gate path:** `G2` primary + `G4` symmetry/failover, matching canonical `G2 + G4` in [D4 domain](../domains/04-body-comfort-lighting.md) §6.

### 1.2 Variant applicability

| Variant | Applicability of `ECU-BD-HLD-R` | Configuration delta *(assumption)* |
|---|---|---|
| `VAR-CEV-001` | Optional matrix ADB; Class C/V passing beam + DRL + turn mandatory | Matrix segment count 12 *(illustrative)*; E/W/T classes disabled by coding if not type-approved |
| `VAR-PSUV-001` | Full matrix ADB with AHB shading, V/E/W/T AFS classes, bending T-signal, levelling | Matrix segment count 24–32 *(illustrative)*; UN R48/R123 and UN R149 market coding enabled |
| `VAR-CVAN-001` | Class C + V passing beam, DRL/turn, reinforced thermal duty for 24 V option | ADB and bending mode coded off; 24 V load-dump and eFuse trip curve variant |

Variant coding is authenticated NVM with CRC and monotonic version; invalid CRC defaults to compliant Class C low beam (`REQ-HLDR-CF-001`).

---

## 2. Use-Case Catalogue (`UC-HLDR-*`)

ASIL, budgets, counts and currents are *(illustrative)* unless a reference is given. Trace anchors use canonical D4 IDs.

| ID | Use case | Trigger / preconditions | Lead actors | Safety / ASIL *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-HLDR-01` | Compliant Class C dipped beam and manual high beam | Lighting switch ON or automatic low-beam request; KL15 RUN | `HPC-CENTRAL`, `ECU-BD-LCM`, `ECU-BD-HLD-R` | ASIL B (visibility) | Class C ON <=2 s below 1,000 lx *[Ref 1, Ref 2]*; manual main beam ON/OFF by simple immediate action, no sub-menu *[Ref 1]* | `REQ-BODY-EXT-011`, [Ref 1] |
| `UC-HLDR-02` | Adaptive driving bean shading on right side with symmetric bean | `HPC-ADAS` detects glaring road user; ADB enabled; lamps healthy | `HPC-ADAS`, `ZCU-FR`, `ECU-BD-HLD-R`, `ECU-BD-HLD-L` | ASIL B (anti-glare) | E2E Profile 2 + SecOC shaded mask at 20 ms cycle *(illustrative)*; adaptation <=2.5 s *[Ref 15]*; ADB OFF above 7,000 lx *[Ref 1]* | `REQ-BODY-EXT-011`, `UC-BD-03` |
| `UC-HLDR-03` | AFS class transitions C / V / E / W and bending T-signal | Speed, road luminance, wiper/wetness, steering inputs | `HPC-ADAS`, `ECU-BD-RLS`, `ECU-BD-HLD-R` | ASIL B | V <=60 km/h or <=50 km/h / 1 cd/m2 / 10 lx; E >60 km/h plus motorway or >110 km/h; W only with fog off and wetness or wiper >=2 min; T radius <=500 m *[Ref 1]* | `REQ-BODY-EXT-011`, [Ref 1, Ref 3] |
| `UC-HLDR-04` | Right DRL, turn indicator, hazard and emergency stop signal | Ignition ON, stalk or hazard, emergency braking >50 km/h | `ECU-BD-COL`, `ECU-BD-LCM`, `ECU-BD-HLD-R` | QM / ASIL B on crash path | Indicator 90 ± 30/min, <=1 s ON, <=1.5 s extinction; ESS 4.0 ± 1.0 Hz >50 km/h *[Ref 1]* | `REQ-BODY-EXT-011`, [Ref 1] |
| `UC-HLDR-05` | Automatic headlamp activation and daylight switch-off | Ambient lux from `ECU-BD-RLS` crosses 1,000 / 7,000 lx | `ECU-BD-RLS`, `ZCU-FR`, `ECU-BD-HLD-R` | ASIL B | ON <=2 s below 1,000 lx; OFF >5 s and <=300 s above 7,000 lx; no tunnel/tree-shade flicker *[Ref 1, Ref 2]* | `REQ-BODY-EXT-011`, [Ref 1, Ref 2] |
| `UC-HLDR-06` | Thermal derate, crank dip and limp-home fallback | Junction rise, ISO 16750-2 supply dip, eFuse trip | `ECU-EN-EFUSE`, `ECU-EN-PWR`, `ECU-BD-HLD-R` | ASIL B | Stepwise matrix current derate → compliant Class C low beam → off if eFuse trips; non-flashing AFS failure tell-tale *[Ref 1]*; UN R123 failure photometry *[Ref 3]* | `REQ-BODY-SYS-029`, [Ref 1, Ref 3, Ref 11] |
| `UC-HLDR-07` | Diagnostics, EOL calibration and signed rollback | Authorised tester via DoIP/UDS; signed OTA campaign | `ECU-SY-DCM`, `ECU-SY-OTA`, `ZCU-FR` | QM / security-critical | `0x27`/`0x29` gated `0x2E` and `0x31` segment open/short, leveling learn and lux hysteresis; DTC snapshot; UDSonLIN `0x3C`/`0x3D` | `REQ-BODY-SYS-021`, `REQ-BODY-SYS-028`, [Ref 9] |

---

## 3. Mandatory Requirement Types (8 types, 24 rows)

Every row uses the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical D4 ID. Unsourced numeric values are *(illustrative)* / *(assumption)*; regulatory values cite `[Ref n]`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLDR-FN-001` | SYS.2 | On E2E-valid `AdbShadingMask` the right lamp shall energise only unshaded segments, maintain cut-off and Class C illumination, and preserve bean symmetry with `ECU-BD-HLD-L`. | Prevent right-side glare and asymmetric illumination | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, `UC-BD-03`, [Ref 1, Ref 14] | Optics bench plus left-right symmetry HIL | `UC-HLDR-02` |
| `REQ-HLDR-FN-002` | SWE.1 | The ECU shall enforce UN R48 AFS activation predicates for V, E, W and T signals from protected inputs, defaulting to Class C whenever no other passing-beam class applies. | Normative automatic AFS operation without glare | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, [Ref 1 para. 6.22.7.4.1–6.22.7.4.5], [Ref 3 Annex 10] | Signal-matrix HIL and type-approval test drive | `UC-HLDR-03` |
| `REQ-HLDR-FN-003` | SWE.1 | Manual main-beam switching and deactivation of automatic adaptation shall be by a simple, immediate operation without sub-menus, and neutral AFS state plus return to automatic shall always be possible. | Normative manual override and neutral-state access | ASIL B *(illustrative)* / P0 | `REQ-BODY-EXT-011`, [Ref 1 para. 6.22.7.1.3, 6.22.7.5] | HMI stalk HIL and driver test | `UC-HLDR-01`, `UC-HLDR-03` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLDR-PT-001` | SYS.2 | ADB shading commands shall be cyclohexic at 20 ms *(illustrative)* with E2E Profile 2 CRC, counter and Data-ID plus SecOC MAC; timeout fallback to compliant low beam within 100 ms *(illustrative)*; sudden-appearance ADB adaptation <=2.5 s *[Ref 15]*. | Fresh deterministic shading; bounded loss reaction; normative adaptation | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, [Ref 7, Ref 15], `REQ-BD-PT-002` | Bus trace, counter-skip/CRC injection and glare-target bench | `UC-HLDR-02` |
| `REQ-HLDR-PT-002` | SYS.2 | Automatic dipped beam shall switch ON within 2 s below 1,000 lx and switch OFF after more than 5 s and no more than 300 s above 7,000 lx; adaptive main beam shall switch OFF above 7,000 lx; direction indicator 90 ± 30/min with <=1 s ON and <=1.5 s extinction; ESS 4.0 ± 1.0 Hz above 50 km/h. | Normative UN R48 lighting timings | ASIL B *(illustrative)* / P1 | `REQ-BODY-EXT-011`, [Ref 1 Annex 13, para. 6.5.9, 6.22.9.4.1.3, 6.23.7], [Ref 2] | Lux-chamber stepped illuminance and photometric flash test | `UC-HLDR-01`, `UC-HLDR-04`, `UC-HLDR-05` |
| `REQ-HLDR-PT-003` | SWE.2 | DRL and turn PWM shall run at 400 Hz *(illustrative)*; matrix constant-current update latency from RTE runnable to driver register shall be under 5 ms *(illustrative)*; parked quiescent target <100 µA per 12 V ECU *(sourced target)*. | Flicker-free actuation, bounded phase lag, low stand drain | QM / ASIL B *(illustrative)* / P2 | `REQ-BODY-EXT-011`, `REQ-BD-PT-004`, [Ref 3 para. 5.11.2, Ref 13] | Oscilloscope, flicker measurement and LV 124 E-19 sleep test | `UC-HLDR-04`, `UC-HLDR-06` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLDR-SF-001` | SYS.1 | Safety Goal: preserve legally required right-front illumination and prevent glare under single-point faults in the right headlamp path, reaching compliant passing-beam or off safe state within FTTI under 200 ms *(illustrative)*. | HARA-derived visibility and anti-glare goal | ASIL B *(illustrative)* / P0 | `REQ-BODY-EXT-011`, `REQ-BD-SF-001`, [Ref 4, Ref 1 para. 6.22.9.3.3] | HARA, FTA, FMEDA and fault-injection bench | `UC-HLDR-01`, `UC-HLDR-02`, `UC-HLDR-06` |
| `REQ-HLDR-SF-002` | SYS.2 | TSR: any E2E mismatch, SecOC failure, segment open/short, loss of thermal ADC, watchdog expiry or leveling plausibility fault shall disable ADB and command Class C default; if Class C itself is faulty, all affected light sources shall stop emitting together. | Deterministic safe state; UN R123/R149 failure photometry | ASIL B *(illustrative)* / P0 | `REQ-BD-SF-002`, [Ref 3 para. 5.7.2–5.7.3, 5.9, Ref 14] | Bus, current-sense and ADC fault injection | `UC-HLDR-02`, `UC-HLDR-06` |
| `REQ-HLDR-SF-003` | SWE.1 | SSR: safety-relevant light enables shall use dual-inverted storage with independent compare, E2E state-machine gating and Dem reporting; ASIL B runnables shall be temporally and spatially partitioned from QM choreography runnables for FFI. | Independence and FFI per ISO 26262 Part 6 | ASIL B *(illustrative)* / P0 | `REQ-BD-SF-003`, [Ref 5, Ref 12] | Unit fault injection plus OS timing-partition test | `UC-HLDR-06`, `UC-HLDR-07` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLDR-SE-001` | SYS.2 | `AdbShadingMask`, `AfsControlSignal` and `LampCmd` CAN FD I-PDUs shall carry AUTOSAR SecOC freshness counter and MAC via PduR/CSM; invalid MAC or replay shall be rejected and logged without altering lamp state. | Prevent forged glare or blackout commands | Security-critical / P0 | `REQ-BD-SE-002`, `REQ-BODY-SYS-021`, [Ref 6] | SecOC MAC corruption and replay HIL | `UC-HLDR-02`, `UC-HLDR-03` |
| `REQ-HLDR-SE-002` | SWE.1 | `0x2E` writes to lux hysteresis, leveling offsets and matrix calibration, plus `0x31` calibration routines, shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM-backed storage with anti-rollback counter. | Align with UDS access control and UN R156 SUMS | Security-critical / P1 | `REQ-BD-SE-003`, `REQ-BODY-SYS-028`, [Ref 9, Ref 16] | Negative-response and rollback test | `UC-HLDR-07` |
| `REQ-HLDR-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation, unexpected SOME/IP-SD offers and LIN NAD spoofing, and forward security events to `ECU-SY-SEC` without exposing key material. | Bound diagnostic and service attack surface | Security-critical / P1 | `REQ-BD-SE-004`, `REQ-BODY-SYS-028`, [Ref 16] | Fuzz test on DoIP, SOME/IP-SD and LIN NAD | `UC-HLDR-07` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLDR-DI-001` | SYS.2 | The ECU shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*, and UDSonLIN `0x3C`/`0x3D` for the matrix driver responder with N_As 1000 ms *(standard)*. | Common EOL and service diagnostic baseline | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002`, [Ref 9, Ref 10, Ref 17] | UDS conformance and UDSonLIN multi-frame test | `UC-HLDR-07` |
| `REQ-HLDR-DI-002` | SWE.1 | On any lamp fault the ECU shall store a DTC with snapshot of battery voltage, driver junction temperature, per-segment current bitmap and last valid `AdbShadingMask` *(illustrative)*, and activate the non-flashing AFS failure tell-tale. | Field root cause and regulatory failure indication | ASIL B *(illustrative)* / P1 | `REQ-BD-DI-003`, [Ref 1 para. 6.22.8.2] | Fault injection plus DTC snapshot and tell-tale check | `UC-HLDR-06`, `UC-HLDR-07` |
| `REQ-HLDR-DI-003` | SWE.3 | `0x31` RoutineControl shall cover matrix segment open/short test, leveling end-of-range learn and auto-lux hysteresis learn, storing pass/fail plus checksum in NVM; unsafe routines are inhibited when vehicle speed exceeds 5 km/h *(illustrative)*. | Traceable EOL calibration with road-safety interlock | ASIL B *(illustrative)* / P1 | `REQ-BD-DI-004`, [Ref 9] | EOL HIL plus speed-inhibit test | `UC-HLDR-07` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLDR-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` *(assumption)* and set segment count, AFS class enable mask and ADB availability; invalid CRC defaults to Class C low beam. | One binary family across variants | QM / ASIL B *(illustrative)* / P1 | `REQ-BD-CF-001`, `REQ-BODY-SYS-028` | Variant matrix HIL plus NVM CRC corruption | `UC-HLDR-07` |
| `REQ-HLDR-CF-002` | SWE.2 | Market coding shall select UN R48/R123/R149 predicates or FMVSS market policy without modifying safety mechanism source code; LDF NADs and CAN FD I-PDU IDs shall be variant-generated. | Regulatory compliance by data, not forks | ASIL B *(illustrative)* / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-003`, [Ref 1, Ref 3, Ref 14] | Market-variant regulatory bench plus LDF check | `UC-HLDR-03`, `UC-HLDR-05` |
| `REQ-HLDR-CF-003` | SWE.3 | Thermal derate curve, eFuse trip threshold, lux hysteresis and leveling limits shall be CRC-protected calibration sets with independent default-to-safe values on invalid NVM. | Deterministic behaviour under corrupt calibration | ASIL B *(illustrative)* / P1 | `REQ-BD-CF-004`, `REQ-BD-EN-003` | Calibration-corruption fault injection | `UC-HLDR-06` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLDR-IF-001` | SYS.2 | `AdbShadingMask`, `AfsControlSignal`, `VehicleSpeed`, `AmbientLux`, `SteerAngle` and `LevelingCmd` shall arrive over CAN FD via `ZCU-FR` with little-endian byte order, AUTOSAR E2E Profile 2 and SecOC MAC on shading commands *(illustrative)*. | Protected deterministic zone command transport | ASIL B *(illustrative)* / P1 | `REQ-BD-IF-001`, `REQ-BD-SE-002`, [Ref 7, Ref 8] | Bus trace plus E2E/SecOC fault injection | `UC-HLDR-02`, `UC-HLDR-03` |
| `REQ-HLDR-IF-002` | SWE.2 | Local LIN 2.2A / ISO 17987 channel to the matrix driver responder shall use 19.2 kbit/s *(illustrative)*, 8-byte frames with enhanced checksum plus payload counter, unique NAD and UDSonLIN `0x3C`/`0x3D`; diagnostic frames use classic checksum *[Ref 17]*. | Low-cost deterministic LED actuator bus | ASIL B *(illustrative)* / P2 | `REQ-BD-IF-003`, `REQ-BD-PT-003`, [Ref 2, Ref 3, Ref 17] | LIN schedule timing and checksum injection | `UC-HLDR-02`, `UC-HLDR-07` |
| `REQ-HLDR-IF-003` | SWE.1 | The ECU shall publish `LampFaultBitmap`, `AfsModeState`, `AdbActive`, `PeerShadingState` and `TellTaleReq` to `ECU-BD-HLD-L`, `ECU-BD-LCM` and `HPC-CENTRAL` over E2E CAN FD / SOME-IP gateway with 100 ms *(illustrative)* heartbeat; heartbeat loss shall freeze shading. | Closed-loop symmetry without stale-command hazards | ASIL B *(illustrative)* / P1 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Gateway SiL heartbeat-loss test | `UC-HLDR-02`, `UC-HLDR-06` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-HLDR-EN-001` | HWE | Electronics shall survive ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start and -14 V / 60 s reverse polarity; LV 124 Part I E-01..E-23 and CISPR 25 / ISO 11452 / UN R10 EMC qualification apply separately. | 12 V vehicle electrical and EMC stress survival | QM / ASIL B availability / P0 | `REQ-BD-EN-001`, `REQ-BD-EN-002`, [Ref 11] | ISO 16750-2 bench plus EMC chamber | `UC-HLDR-06` |
| `REQ-HLDR-EN-002` | HWE | Matrix driver shall derate per-segment constant current on junction-temperature rise and fall back to compliant Class C low beam before thermal shutdown; hardware comparator shall cut outputs on overcurrent without MCU intervention *(threshold illustrative)*. | Prevent LED damage and legal lighting loss | ASIL B *(illustrative)* / P1 | `REQ-BD-EN-003`, `REQ-BD-SF-004` | Thermal chamber plus short-circuit bench | `UC-HLDR-06` |
| `REQ-HLDR-EN-003` | SYS.2 | During cold-crank dip the `ZCU-FR` shall retain compliant exterior lighting while shedding seats, blower, ambient and sunroof first; parked quiescent target <100 µA per 12 V ECU *(sourced target)* with LIN go-to-sleep *[Ref 2, Ref 13]*. | Preserve visibility while protecting start and stand-time battery | ASIL B *(illustrative)* / P0 | `REQ-BD-EN-004`, `REQ-BODY-SYS-029`, `REQ-BD-PT-004`, [Ref 11, Ref 13] | Crank-profile HIL and LV 124 E-19 sleep measurement | `UC-HLDR-06` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Development chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | ID | Work product / design statement | Paired test artifact | Verification focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-HLDR-001` | Legal right-front lighting, anti-glare and visibility intent across variants and markets | `ATP-HLDR-001` (Acceptance Test Plan) | UN R48/R123/R149 compliance, symmetry acceptance | `REQ-BODY-EXT-011`, `REQ-BD-FN-003`, [Ref 1, Ref 14] | **Status**: Approved |
| `SYS.1` | `SYS1-HLDR-001` | Vehicle safety goal: preserve legal right-front illumination and prevent glare, ASIL B *(illustrative)*, FTTI under 200 ms *(illustrative)* | `ATP-HLDR-002` (Safety Acceptance Plan) | HARA, FTA, FMEDA, type-approval test drive | `REQ-HLDR-SF-001`, [Ref 1, Ref 4] | **Status**: Approved |
| `SYS.2` | `SYS2-HLDR-001` | Allocation to `ZCU-FR`, `HPC-ADAS` producer, `ECU-BD-HLD-L` peer mirror, TSR and safe state | `STP-HLDR-001` (System Integration Test Plan) | Bus fault injection, peer symmetry failover, timing budget | `REQ-HLDR-SF-002`, `REQ-HLDR-PT-001` | **Status**: Approved |
| `HWE` | `HWE-HLDR-001` | LED matrix driver, constant-current channels, thermal sensor, eFuse, LIN transceiver, HSI | `STP-HLDR-002` (Hardware Integration Test Plan) | ISO 16750-2, thermal derate curve, short circuit, EMC | `REQ-HLDR-EN-001`, `REQ-HLDR-EN-002` | **Status**: Approved |
| `SWE.1` | `SWE1-HLDR-001` | Software requirements and SSR: AFS predicates, E2E/SecOC gating, dual-inverted enables, Dem reporting | `ITP-HLDR-001` (SW Requirements Verification / Integration Plan) | Requirements review, E2E state-machine checks, FFI | `REQ-HLDR-FN-002`, `REQ-HLDR-SF-003`, [Ref 5] | **Status**: Approved |
| `SWE.2` | `SWE2-HLDR-001` | AUTOSAR CP SWC partition, RTE/VFB ports, OS tasks, scheduling and calibration interfaces | `ITP-HLDR-002` (Software Integration Test Plan) | Timing partition test, RTE integration, bus trace | `REQ-HLDR-IF-001`, `REQ-HLDR-IF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-HLDR-001` | Module detailed design: runnables, state machines, debounce/hysteresis, return codes, limp-home | `UTP-HLDR-001` (Unit Test Plan) | Branch/MC/DC coverage, fault injection, boundary values | `REQ-HLDR-PT-002`, `REQ-HLDR-DI-003` | **Status**: Approved |
| `SWE.4` | `SWE4-HLDR-001` | MISRA C:2025 / CERT C constructs: static allocation, bounded loops, dual-inverted storage, E2E guard before actuation | `UTP-HLDR-002` (Unit Verification Report) | Static analysis, compiler checks, unit fault injection | `REQ-HLDR-SF-003`, [Ref 5] | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

Plain-code tool references only: `specify`, `spec-kit-v-model` v0.7.2, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `Implements`-directive guard.

| Artifact ID | Content | Gate / bidirectional link | Verification | Status |
|---|---|---|---|---|
| `HAZ-HLDR-001` | HARA, FTA, FMEDA for glare, darkness, asymmetric shading and thermal runaway | Feeds `SYS1-HLDR-001` Goal and `SYS2-HLDR-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `SYS-HLDR-001` | System requirements and technical safety concept for `ECU-BD-HLD-R` | Traces `DOM-HLDR-001` → `HWE-HLDR-001` / `SWE1-HLDR-001` | System review plus `STP-HLDR-001` | **Status**: Approved |
| `ARCH-HLDR-001` | AUTOSAR CP SWC architecture and HSI | Realises `SWE2-HLDR-001`; `**Implements**: REQ-HLDR-IF-001, REQ-HLDR-IF-002` | `ITP-HLDR-002` | **Status**: Approved |
| `MOD-HLDR-001`..`004` | Module design per SWC in Section 6 | Realises `SWE3-HLDR-001`; `**Implements**: REQ-HLDR-FN-001..003, REQ-HLDR-DI-002..003` | `UTP-HLDR-001` | **Status**: Approved |
| `TRACE-HLDR-001` | Bidirectional traceability matrix DOM ↔ SYS.1 ↔ SYS.2 ↔ HWE ↔ SWE.1..SWE.4 | Covers all 24 requirement rows and all 8 paired test plans | Coverage check at every gate | **Status**: Approved |

### 4.3 Functional / safety / non-functional chain summary

| Chain | Level progression | Verification anchor |
|---|---|---|
| Functional / algorithmic | `SYS.1` beam availability → `SYS.2` AFS/ADB command arbitration → `SWE.1` V/E/W/T predicates and shading mask → `SWE.3` runnable state machines → `SWE.4` guarded mask application | `ATP-HLDR-001`, `ITP-HLDR-001`, `UTP-HLDR-001` |
| Safety (ISO 26262) | `SYS.1` Safety Goal ASIL B → `SYS.2` TSR and FTTI under 200 ms → `SWE.1` SSR dual-inverted enable → `SWE.3` comparator and E2E state machine → `SWE.4` defensive guards | `ATP-HLDR-002`, `HAZ-HLDR-001`, `UTP-HLDR-002` |
| Non-functional / interface | `SYS.1` UN R48 timing → `SYS.2` CAN FD/LIN E2E + SecOC → `SWE.1` 20 ms / 100 ms budgets *(illustrative)* → `SWE.3` bounded loops → `SWE.4` MISRA checks | `STP-HLDR-001`, `ITP-HLDR-002` |
| Hardware and domain | `DOM` regulatory lighting → `SYS.1` market predicates → `SYS.2` `ZCU-FR` placement G2+G4 → `HWE` driver/eFuse/thermal HSI | `STP-HLDR-002`, [Ref 1, Ref 3, Ref 11, Ref 14] |

---

## 5. ECU-Level Architecture and Working Views

### Diagram 1 — Block architecture (DOM / SYS.2 / HWE)

Traces `SYS1-HLDR-001`, `SYS2-HLDR-001`, `HWE-HLDR-001` and `REQ-HLDR-IF-001`.

```mermaid
flowchart TD
  subgraph G3["G3 producers"]
    ADAS["HPC-ADAS ADB shading and AFS predicates"]
    CENT["HPC-CENTRAL power mode coding and OTA"]
    RLS["ECU-BD-RLS ambient lux and wiper state"]
    COL["ECU-BD-COL manual stalk override"]
  end
  subgraph ZFR["G2 ZCU-FR zone and G4 peer"]
    CANFD["CAN FD zone access E2E Profile 2 and SecOC"]
    RTE["AUTOSAR RTE VFB and OS scheduling"]
    SWC1["SWC-BD-ADB-BEAN command decoder"]
    SWC2["SWC-BD-DRL-TURN DRL turn and ESS"]
    SWC3["SWC-BD-LEVELING servo and peer symmetry"]
    SWC4["SWC-BD-THERM-DERATE thermal diag and limp-home"]
    LIN["LIN commander channel and UDSonLIN"]
    SAFE["Hardware overcurrent comparator and eFuse cut-off"]
  end
  subgraph LAMP["Front-right lamp hardware"]
    MATRIX["LED matrix segments and constant-current driver"]
    DRL["DRL and turn LED channels"]
    LEV["Leveling servo and position sensor"]
    THERM["NTC thermal sensors and current sense ADC"]
  end
  PEER["G4 ECU-BD-HLD-L and ECU-BD-LCM peer symmetry"]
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
  SWC1 --> LIN
  SWC2 --> LIN
  SWC3 --> LIN
  LIN --> MATRIX
  LIN --> DRL
  LIN --> LEV
  THERM --> SWC4
  SWC4 --> SAFE
  SAFE --> MATRIX
  SWC4 --> CANFD
```

### Diagram 2 — Power and signal path with redundancy topology (HWE / G1 / G4)

Traces `REQ-HLDR-EN-002`, `REQ-HLDR-EN-003`, `REQ-HLDR-SF-002`.

```mermaid
flowchart LR
  KL30["KL30 battery rail"] --> EFUSE["Smart eFuse right lamp group"]
  EFUSE --> DRV["LED matrix constant-current driver"]
  EFUSE --> MCU["ZCU-FR ASIL B control partition"]
  MCU -->|"LIN MatrixSetpoint"| DRV
  DRV --> MAT["Right LED matrix and DRL channels"]
  MAT --> SENSE["Per-segment current and NTC sensing"]
  SENSE --> DRV
  DRV -->|"checksum and counter"| MCU
  COMP["Hardware overcurrent comparator"] -->|"independent cut-off"| DRV
  SENSE --> COMP
  MCU <-->|"PeerShadingState CAN FD"| LEFT["ECU-BD-HLD-L peer"]
  CORR["Hardware correlation comparator"] -->|"safe Class C default"| DRV
  MCU --> CORR
  LEFT --> CORR
```

### Diagram 3 — Functional decision flow and safe-state branch (FR / ALG)

Realises `REQ-HLDR-FN-001`, `REQ-HLDR-FN-002`, `REQ-HLDR-SF-002`, `REQ-HLDR-PT-002`.

```mermaid
flowchart TD
  CMD["Receive AdbShadingMask AfsSignal Lux Speed Steer"] --> E2E{"E2E CRC counter Data-ID and SecOC valid"}
  E2E -->|"Invalid"| LIMP["Disable ADB and command compliant Class C low beam"]
  E2E -->|"Valid"| PRED{"UN R48 class predicates satisfied"}
  PRED -->|"No"| CLC["Select Class C default passing beam"]
  PRED -->|"Yes"| MODE["Select V E W T or AHB shading from predicates"]
  MODE --> SYM{"Peer symmetry and leveling plausible"}
  SYM -->|"No"| LIMP
  SYM -->|"Yes"| THERM{"Thermal current or lux dwell OK"}
  THERM -->|"No"| DERATE["Derate matrix current then fall back to Class C"]
  THERM -->|"Yes"| APPLY["Apply symmetric bean mask and constant-current setpoints"]
  APPLY --> FB["Read segment current NTC and leveling feedback"]
  FB --> CONF{"Two consecutive frames confirm commanded state"}
  CONF -->|"No"| DIAG["Report Dem DTC snapshot and assert AFS tell-tale"]
  CONF -->|"Yes"| PUB["Publish LampFaultBitmap AfsModeState AdbActive PeerShadingState"]
  LIMP --> DIAG
  DERATE --> DIAG
  CLC --> PUB
  DIAG --> PUB
```

### Diagram 4 — Interaction sequence: right ADB shading, symmetry and fallback (SYS.2 / SWE.2)

Realises `REQ-HLDR-PT-001`, `REQ-HLDR-SE-001`, `REQ-HLDR-SF-002`.

```mermaid
sequenceDiagram
  participant ADAS as HPC-ADAS shading planner
  participant ZCU as ZCU-FR CAN FD gateway
  participant DEC as SWC-BD-ADB-BEAN
  participant DRV as Constant-current driver responder
  participant DIAG as SWC-BD-THERM-DERATE
  participant LEFT as ECU-BD-HLD-L peer
  ADAS->>ZCU: AdbShadingMask Profile 2 CRC counter SecOC MAC
  ZCU->>ZCU: Verify SecOC and route protected I-PDU
  ZCU->>DEC: RTE command with E2E check status
  DEC->>LEFT: Request PeerShadingState symmetry check
  LEFT-->>DEC: PeerShadingState and heartbeat
  alt E2E valid predicates and symmetry OK
    DEC->>DRV: LIN MatrixSetpoint with payload counter
    DRV-->>DEC: Segment current bitmap and NTC temperature
    DEC->>ZCU: AfsModeState AdbActive LampFaultBitmap
  else Counter jump MAC failure asymmetry or 100 ms timeout
    DEC->>DIAG: Report lost communication or asymmetry
    DIAG->>DRV: Force compliant Class C low beam
    DIAG->>ZCU: Non-flashing AFS failure tell-tale request
    ZCU->>ADAS: ADB unavailable status
  end
```

### Diagram 5 — Operational state machine (SWE.3)

Realises `REQ-HLDR-EN-003`, `REQ-HLDR-SF-002`, `REQ-HLDR-PT-002`.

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
  SLEEP --> INIT: LIN wake 250 us to 5 ms and signed boot verified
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
  CLASS_C --> LIMP: E2E SecOC thermal ADC or symmetry fault
  ADB --> LIMP: Asymmetric shading or peer disagreement
  LIMP --> CLASS_C: Fault cleared and diagnostic reset
  CLASS_C --> SERVICE: Tester present and speed under 5 km/h
  SERVICE --> CLASS_C: Routine complete and CRC stored
  SERVICE --> LIMP: Calibration CRC invalid
  CLASS_C --> SLEEP: IG off and parked low-Iq delay elapsed
```

### 5.1 Cross-domain signal and service contract

All cycles, timeouts, byte orders and thresholds are *(illustrative)* / *(assumption)* unless a reference is given.

| Signal / service | Producer → consumer | Transport and protection | Cycle / timeout | Safe default |
|---|---|---|---|---|
| `AdbShadingMask` | `HPC-ADAS` → `ZCU-FR` → `ECU-BD-HLD-R` | CAN FD, E2E Profile 2, SecOC MAC *[Ref 6, Ref 8]* | 20 ms / 100 ms | Compliant Class C low beam |
| `AfsControlSignal` (V/E/W/T) | `HPC-ADAS` / `ECU-BD-RLS` → `ECU-BD-HLD-R` | CAN FD E2E Profile 2 | 20 ms / 100 ms | Class C neutral state *[Ref 1, Ref 3]* |
| `AmbientLux`, `WiperActive`, `VehicleSpeed`, `SteerAngle` | `ECU-BD-RLS`, `ECU-CH-ESC`, `ZCU-FR` | CAN FD / LIN, checksum + counter | 20–50 ms / 150 ms | Hold predicate false → Class C |
| `LevelingCmd` | `HPC-ADAS` / `ECU-BD-LCM` → `ECU-BD-HLD-R` | CAN FD E2E Profile 2 | 50 ms / 200 ms | Nominal leveling held, ADB disabled on implausible feedback |
| `PeerShadingState` | `ECU-BD-HLD-R` ↔ `ECU-BD-HLD-L` | CAN FD E2E Profile 2 | 20 ms / 100 ms | Class C on peer disagreement or heartbeat loss |
| `MatrixSetpoint`, `DrlTurnCmd` | `ECU-BD-HLD-R` → LIN matrix responder | LIN 2.2A / ISO 17987, 19.2 kbit/s, enhanced checksum + counter | 20 ms / 150 ms | Responder hardware default low beam |
| `LampFaultBitmap`, `AfsModeState`, `AdbActive`, `TellTaleReq` | `ECU-BD-HLD-R` → `ECU-BD-LCM` / `HPC-CENTRAL` | CAN FD E2E Profile 2, SOME/IP via zone gateway | 100 ms / 300 ms | Non-flashing AFS failure tell-tale *[Ref 1]* |
| UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` | `ECU-SY-DCM` → `ZCU-FR` and LIN NAD | DoIP + `0x27`/`0x29` gate, UDSonLIN `0x3C`/`0x3D` *[Ref 9, Ref 17]* | P2 50 ms, P2* 5000 ms, S3 5000 ms, N_As 1000 ms *(standard)* | Deny writes, preserve Class C safe state |

### 5.2 Scheduling and resource budget

| OS task / runnable | Period *(illustrative)* | Priority | ASIL partition | WCET budget *(illustrative)* | SWC owner |
|---|---|---|---|---|---|
| `10ms_SafetyInput` (E2E/SecOC status, current/thermal ADC) | 10 ms | Highest | ASIL B | 1.2 ms | `SWC-BD-ADB-BEAN`, `SWC-BD-THERM-DERATE` |
| `20ms_BeamMatrix` (mask arbitration, current setpoints) | 20 ms | High | ASIL B | 2.5 ms | `SWC-BD-ADB-BEAN`, `SWC-BD-THERM-DERATE` |
| `20ms_LinMatrixTx` (LIN schedule slot) | 20 ms | High | ASIL B | 1.0 ms | `SWC-BD-THERM-DERATE`, `SWC-BD-DRL-TURN` |
| `50ms_LightingAndLeveling` (DRL/turn cadence, leveling) | 50 ms | Medium | ASIL B / QM | 1.5 ms | `SWC-BD-DRL-TURN`, `SWC-BD-LEVELING` |
| `100ms_DiagAndPublish` (Dem, UDS, status PDU) | 100 ms | Low | QM / ASIL B monitor | 2.0 ms | `SWC-BD-THERM-DERATE` |
| Background (NVM, calibration CRC, parked low-Iq coordination) | Event | Lowest | QM | 3.0 ms | `SWC-BD-THERM-DERATE` |

Flash/RAM budget: 96 KB flash and 24 KB RAM *(illustrative)* within `ZCU-FR` ASIL B partition; static allocation only, no heap.

---

## 6. Per-SWC Detailed Design

Four SWCs implement the domain 04 canonical set (`SWC-BD-ADB-BEAN`, `SWC-BD-DRL-TURN`, `SWC-BD-LEVELING`, `SWC-BD-THERM-DERATE`), with fault/diagnostics consolidated into the thermal supervisor *(assumption)*. All cycles, thresholds, currents, segment counts and DTC/DID/RID numbers in Section 6 are *(illustrative)* / *(assumption)* unless tied to a numbered reference.

### 6.1 `SWC-BD-ADB-BEAN` — Right Beam Matrix and AFS/AHB Command Decoder

**Role / ASIL:** ASIL B *(illustrative)*. **Status**: Approved · `**Implements**: REQ-HLDR-FN-001, REQ-HLDR-FN-002, REQ-HLDR-SF-002, REQ-HLDR-PT-001`. AUTOSAR CP: ASIL B runnable group on `20ms_BeamMatrix`, RTE ports `AdbShadingMask`, `AfsControlSignal`, `AmbientLux`, `PeerShadingState`, `SegmentMaskOut`.

#### Diagram 6 — `SWC-BD-ADB-BEAN` block architecture (SWE.2)

```mermaid
flowchart TD
  CMD["RTE AdbShadingMask and AfsControlSignal"] --> E2E["E2E Profile 2 and SecOC gate"]
  LUX["AmbientLux and wiper state"] --> PRED["UN R48 V E W T and 7000 lx predicates"]
  PEER["PeerShadingState"] --> SYM["Left-right symmetry comparator"]
  E2E --> ARB["Beam class and shading arbiter"]
  PRED --> ARB
  SYM --> ARB
  ARB --> OUT["SegmentMaskOut and constant-current setpoints"]
  ARB --> SAFE["Class C default branch"]
```

#### Diagram 7 — `SWC-BD-ADB-BEAN` decision flowchart (SWE.3)

```mermaid
flowchart TD
  START["Receive shading and predicate inputs"] --> OK{"E2E SecOC and peer heartbeat OK"}
  OK -->|"No"| CLASS_C["Force Class C low beam and Dem event"]
  OK -->|"Yes"| LUX7000{"Ambient above 7000 lx"}
  LUX7000 -->|"Yes"| ADBOFF["Switch OFF adaptive main beam"]
  LUX7000 -->|"No"| CLASS{"V E W T or Class C predicate"}
  CLASS -->|"None"| CLASS_C
  CLASS -->|"ADB"| SYM{"Bean mask symmetric within tolerance"}
  SYM -->|"No"| CLASS_C
  SYM -->|"Yes"| APPLY["Apply right segment mask"]
  ADBOFF --> CLASS_C
```

#### Diagram 8 — `SWC-BD-ADB-BEAN` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant ZCU as ZCU-FR RTE
  participant BEAN as SWC-BD-ADB-BEAN
  participant PEER as ECU-BD-HLD-L
  participant DRV as SWC-BD-THERM-DERATE
  participant DEM as Dem and FiM
  ZCU->>BEAN: AdbShadingMask with E2E_OK and SecOC_OK
  BEAN->>PEER: Request symmetry state
  PEER-->>BEAN: PeerShadingState within tolerance
  alt Shading valid and ambient under 7000 lx
    BEAN->>DRV: SegmentMaskOut and current limits
    DRV-->>BEAN: Two-frame confirmation
  else Timeout or asymmetry or ambient above 7000 lx
    BEAN->>DRV: Class C default segment mask
    BEAN->>DEM: Report B2212-01 or B2212-02
    DEM-->>ZCU: Non-flashing AFS failure tell-tale
  end
```

### 6.2 `SWC-BD-DRL-TURN` — DRL, Turn Indicator, Hazard and ESS Actuation

**Role / ASIL:** QM with ASIL B crash/hazard override *(illustrative)*. **Status**: Approved · `**Implements**: REQ-HLDR-FN-003, REQ-HLDR-PT-002, REQ-HLDR-PT-003`. AUTOSAR CP: `50ms_LightingAndLeveling`, RTE ports `DrlCmd`, `TurnHazardCmd`, `EssCmd`, `DrlTurnDutyOut`, `TellTaleReq`.

#### Diagram 9 — `SWC-BD-DRL-TURN` block architecture (SWE.2)

```mermaid
flowchart TD
  CMD["RTE DrlCmd TurnHazardCmd EssCmd"] --> ARB["Priority arbiter crash and hazard first"]
  LOW["Low-beam active flag"] --> DIM["DRL dimming and low-beam priority"]
  REG["UN R48 timing monitor"] --> CAD["90 per min flash and ESS 4 Hz gate"]
  ARB --> DIM
  ARB --> CAD
  DIM --> PWM["400 Hz PWM command"]
  CAD --> PWM
  PWM --> OUT["RTE DrlTurnDutyOut to LIN responder"]
```

#### Diagram 10 — `SWC-BD-DRL-TURN` decision flowchart (SWE.3)

```mermaid
flowchart TD
  REQ["DRL turn or hazard request"] --> CRASH{"Crash or hazard override active"}
  CRASH -->|"Yes"| HAZ["Force hazard flash 90 per min"]
  CRASH -->|"No"| ESS{"Emergency braking above 50 km/h"}
  ESS -->|"Yes"| FLASH4["ESS 4.0 plus minus 1.0 Hz in phase"]
  ESS -->|"No"| LOWBEAM{"Low beam ON"}
  LOWBEAM -->|"Yes"| DRLDIM["Dim DRL or off per market coding"]
  LOWBEAM -->|"No"| DRLFULL["Full DRL duty"]
  HAZ --> TIMING{"ON under 1 s and extinction under 1.5 s"}
  TIMING -->|"No"| SAFE["Inhibit channel and report Dem DTC"]
  TIMING -->|"Yes"| OUT["Apply bounded PWM output"]
  DRLDIM --> OUT
  DRLFULL --> OUT
  FLASH4 --> OUT
```

#### Diagram 11 — `SWC-BD-DRL-TURN` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant LCM as ECU-BD-LCM
  participant DRL as SWC-BD-DRL-TURN
  participant NODE as LIN lamp responder
  participant DEM as Dem and FiM
  LCM->>DRL: TurnHazardCmd and VehicleSpeed E2E
  DRL->>DRL: Enforce 90 per min flash and 1 s ON plus 1.5 s extinction
  DRL->>NODE: LIN DrlTurnDutyOut with counter
  NODE-->>DRL: Channel current and LED open short status
  alt Channel open or short
    DRL->>DEM: Report B2212-07
    DEM-->>LCM: TellTaleReq and isolated channel
  else Channel healthy
    DRL-->>LCM: LampFaultBitmap nominal
  end
```

### 6.3 `SWC-BD-LEVELING` — Headlamp Levelling Servo and Symmetry Monitor

**Role / ASIL:** ASIL B *(illustrative)*. **Status**: Approved · `**Implements**: REQ-HLDR-FN-001, REQ-HLDR-SF-002, REQ-HLDR-DI-003`. AUTOSAR CP: `50ms_LightingAndLeveling`, RTE ports `LevelingCmd`, `HallPos`, `MotorCurrent`, `LevelingDriveOut`.

#### Diagram 12 — `SWC-BD-LEVELING` block architecture (SWE.2)

```mermaid
flowchart TD
  CMD["RTE LevelingCmd and vehicle attitude"] --> LIM["Legal cut-off angle and travel limiter"]
  HALL["Hall position and motor current"] --> PLL["Closed-loop position controller"]
  PEER["Peer leveling position"] --> SYM["Left-right level symmetry check"]
  LIM --> DRV["H-bridge direction and duty"]
  PLL --> DRV
  SYM --> DRV
  DRV --> OUT["RTE LevelingDriveOut and LIN frame"]
  DRV --> DEM["Dem stall and Hall implausible events"]
```

#### Diagram 13 — `SWC-BD-LEVELING` decision flowchart (SWE.3)

```mermaid
flowchart TD
  START["Receive LevelingCmd"] --> VAL{"E2E valid and target in range"}
  VAL -->|"No"| HOLD["Hold nominal level and inhibit ADB"]
  VAL -->|"Yes"| PROG{"Hall progress matches commanded direction"}
  PROG -->|"No"| STALL["Cut motor after stall timeout and report DTC"]
  PROG -->|"Yes"| END{"Target reached and peer symmetric"}
  END -->|"No"| PROG
  END -->|"Yes"| LOCK["Hold position and publish status"]
  HOLD --> DEM["Report Dem event"]
  STALL --> DEM
```

#### Diagram 14 — `SWC-BD-LEVELING` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant ADAS as HPC-ADAS leveling producer
  participant LEV as SWC-BD-LEVELING
  participant SERVO as Leveling servo responder
  participant DEM as Dem and FiM
  ADAS->>LEV: LevelingCmd E2E Profile 2
  LEV->>LEV: Clamp to legal cut-off travel
  LEV->>SERVO: LIN drive direction and Hall target
  SERVO-->>LEV: Hall position and motor current
  alt Hall no-progress or stall
    LEV->>SERVO: Motor cut-off
    LEV->>DEM: Report B2212-06 with snapshot
    DEM-->>ADAS: ADB inhibit and nominal level held
  else Target reached
    LEV-->>ADAS: LevelingAchieved and symmetry OK
  end
```

### 6.4 `SWC-BD-THERM-DERATE` — Thermal/Current Derate, Limp-Home and Diagnostics Supervisor

**Role / ASIL:** ASIL B *(illustrative)*. **Status**: Approved · `**Implements**: REQ-HLDR-EN-002, REQ-HLDR-SF-003, REQ-HLDR-DI-001..003, REQ-HLDR-SE-002..003, REQ-HLDR-EN-003`. AUTOSAR CP: ASIL B monitor with Dem/FiM/Dcm/NvM interface and UDSonLIN gateway.

#### Diagram 15 — `SWC-BD-THERM-DERATE` block architecture (SWE.2)

```mermaid
flowchart TD
  THERM["NTC junction and per-segment current"] --> DER["Derate curve and cut-off guard"]
  EFUSE["eFuse current sense and trip"] --> SAFE["Hardware comparator and safe-state request"]
  UDS["DoIP UDS 0x27 or 0x29"] --> DCM["Dcm session calibration and LIN 0x3C 0x3D gateway"]
  DER --> OUT["Current limit and LIN MatrixSetpoint"]
  DER --> DEM["Dem events and DTC snapshots"]
  SAFE --> OUT
  DCM --> NVM["NvM CRC calibration and RXSWIN"]
  DEM --> NVM
```

#### Diagram 16 — `SWC-BD-THERM-DERATE` decision flowchart (SWE.3)

```mermaid
flowchart TD
  IN["Monitor NTC current supply and UDS"] --> AUTH{"0x27 or 0x29 valid for writes"}
  AUTH -->|"No"| NRC["Return NRC 0x33 and log event"]
  AUTH -->|"Yes"| INTER{"Speed under 5 km/h for actuator routine"}
  INTER -->|"No"| NRC2["Return NRC 0x22"]
  INTER -->|"Yes"| TEMP{"Junction under 105 degC"}
  TEMP -->|"No"| DERATE["Stepwise derate then Class C before 125 degC cut"]
  TEMP -->|"Yes"| OCP{"Overcurrent or eFuse trip"}
  OCP -->|"Yes"| CUT["Hardware cut-off without MCU and store DTC"]
  OCP -->|"No"| RUN["Nominal current and CRC-checked calibration"]
  DERATE --> RUN
```

#### Diagram 17 — `SWC-BD-THERM-DERATE` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant TST as Authorised tester over DoIP
  participant SUP as SWC-BD-THERM-DERATE
  participant DRV as Matrix driver LIN responder
  participant DEM as Dem and FiM
  TST->>SUP: 0x29 Authentication then 0x31 segment open short test
  SUP->>SUP: Check speed under 5 km/h and CRC
  SUP->>DRV: UDSonLIN 0x3C diagnostic request via NAD
  DRV-->>SUP: 0x3D per-segment current results
  alt Thermal overrun during routine
    SUP->>DRV: Derate current and force Class C
    SUP->>DEM: Report B2212-04 with thermal snapshot
  else Routine pass
    SUP->>SUP: Store pass fail and CRC in NvM
    SUP-->>TST: 0x31 positive response
  end
```

### 6.5 SWE.4 code-level design guard (MISRA C:2025 / CERT C)

Safety-critical segment actuation uses static allocation, bounded loops, explicit initialization and dual-inverted safety storage; E2E/SecOC status and thermal derate ceiling are checked before any driver register write, and every rejected command raises a Dem event *(illustrative pattern)*.

```c
/* SWE4-HLDR-001: defensive right-headlamp segment guard, MISRA C:2025 / CERT C style */
typedef struct {
    uint32_t mask;
    uint16_t crc;
    uint8_t  counter;
    uint16_t data_id;
} AdbMaskRightType;

static uint32_t g_enable_primary;   /* 0xA55A5AA5U = enabled */
static uint32_t g_enable_inverse;   /* 0x5AA5A55AU = inverse */

static boolean HLDR_IsSafeEnable(void) {
    return ((g_enable_primary == 0xA55A5AA5U) &&
            (g_enable_inverse == 0x5AA5A55AU));
}

static Std_ReturnType HLDR_ApplyMask(const AdbMaskRightType *mask,
                                     E2E_CheckStatusType e2e_status,
                                     boolean secoc_ok,
                                     uint8_t derate_level) {
    Std_ReturnType ret = E_NOT_OK;
    uint32_t safe_mask = HLDR_CLASS_C_DEFAULT_MASK; /* CRC-checked NVM copy */
    if ((mask == NULL_PTR) || (FALSE == HLDR_IsSafeEnable())) {
        Dem_ReportErrorStatus(HLDR_DEM_CLASS_C_FALLBACK, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if ((E2E_OK == e2e_status) && (TRUE == secoc_ok) &&
        (derate_level < HLDR_DERATE_CUT)) {
        safe_mask = (mask->mask & HLDR_SEGMENT_ENABLE_MASK);
    } else {
        Dem_ReportErrorStatus(HLDR_DEM_E2E_SECOC_OR_THERMAL, DEM_EVENT_STATUS_FAILED);
    }
    /* Bounded fixed-count loop over compiled segment count */
    for (uint8_t i = 0U; i < HLDR_SEGMENT_COUNT; ++i) {
        const boolean on = ((safe_mask & (1UL << i)) != 0UL);
        (void)HLDR_WriteChannel(i, on);
    }
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated Failure Modes, DTC and UDS Matrix

All DTC hex codes, DID/RID numbers and thresholds are *(illustrative)*. DTC status bits, snapshot records and UDS negative responses follow [Ref 9]; the non-flashing AFS failure tell-tale follows [Ref 1 para. 6.22.8.2].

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

UDS services: `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x27` SecurityAccess, `0x29` Authentication, `0x2E`, `0x31`, `0x19`, `0x14` *[Ref 9]*. P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*. Gateway routing over DoIP and UDSonLIN `0x3C`/`0x3D` with classic checksum on diagnostic frames and N_As 1000 ms *[Ref 17]*.

---

## Reality Cross-Check

- **UN R48 / R149 lighting timings (normative, web-verified 2026-12-26).** UN R48 Annex 13 fixes dipped-beam ON <=2 s below 1,000 lx and OFF >5 s but <=300 s above 7,000 lx; 1,000–7,000 lx is at manufacturer discretion; ADB shall switch OFF when ambient illuminance exceeds 7,000 lx (6.22.9.4.1.3, EUR-Lex 42026X2595) *[Ref 1, Ref 2]*. UN R48 6.5.9 fixes direction indicator 90 ± 30 flashes/min, <=1 s to emission and <=1.5 s to first extinction; 6.23.7 fixes ESS 4.0 ± 1.0 Hz above 50 km/h; 6.2.9.2 requires a UN R45 headlamp cleaner when objective luminous flux exceeds 2,000 lm per lamp. SAE J3069 sets <=2.5 s ADB sudden-appearance response (~1.1 s measured / NHTSA typical) *[Ref 15]*. The 20 ms control cycle and 100 ms bus-timeout fallback are local safety reactions, not substitutes for Annex 13 dwell timers.
- **UN R149 / R123 photometric and failure reality (normative).** UN R149 defines road-illumination device approval including AFS and ADB photometric limits (e.g. Table 32 ADB adaptation maximum intensities of 625 cd at 50 m oncoming Line 1 and 1,750 cd at 100 m Line 2, with minimum driving-beam points 5,100 cd at 50R/50V and 2,550 cd at 50L) *[Ref 14]*. UN R123 requires beam-switching devices to withstand 50,000 operations (5.7.1), forbids intermediate/undefined states, and on failure requires either a passing beam or a photometric state with <=1.5 lx in zone IIIb and >=4 lx at a point of Emax (5.7.2–5.7.3) plus a failure signal on light-source failure (5.9); earlier R123 01-series text expressed these limits as 1,300 cd / 3,400 cd, so the homologation baseline must be fixed per market and regulation series *[Ref 3]*. Annex 10 requires the AFS description form to declare V/E/W/T signal physical nature, time constants and failure status — timing calibration is a type-approval deliverable.
- **Logical function and µA parked current (G-01, G-02).** `ECU-BD-HLD-R` is a `ZCU-FR` logical function supervising a persistent intelligent LED matrix driver, not a separate metal ECU. Sourced <100 µA per 12 V ECU parked targets supersede mA-class 01c budgets; verify with LV 124 E-19 after 2 h soak and keep driver standby <10 µA *[Ref 13]*.
- **LIN/UDSonLIN diagnostics (G-10).** LIN 2.2A / ISO 17987 enhanced checksum applies to application frames while `0x3C`/`0x3D` diagnostic frames always use classic checksum; UDSonLIN timing N_As is 1000 ms and the LIN master acts as diagnostic gateway *[Ref 2, Ref 3, Ref 17]*. `0x27` is SecurityAccess, `0x29` is Authentication (retained in ISO 14229-1:2026); UN R156 01 series (in force 2026-06-04) requires per-approval RXSWIN protection and rollback gating *[Ref 9, Ref 16]*.
- **Contradictions and open calibration ledger.** (1) ADB/V/E/W/T fusion is at G3 on `HPC-ADAS`, so lost or forged G3 commands are credible faults that must be covered by the G2 local fallback within FTTI. (2) Safety integrity of the lamp-side hardware comparator depends on supplier HSI and DFA with shared eFuse and KL30. (3) Calibration ledger: OEM HARA ASIL and FTTI/EOTTI; UN R48 Annex 13 lux thresholds and ON/OFF dwell timers; UN R123/R149 market photometry and failure limits; optical simulation of Class C and zone IIIb/Emax; segment count, current and thermal derate curves; crank shed order; CAN FD/LIN schedules, NADs and E2E/SecOC windows; production DTC/DID/RID numbers; leveling end-of-range learn and speed interlock; µA sleep allocation.

---

## References

1. EUR-Lex. [Regulation (EU) 2026/2595 — UN Regulation No. 48, installation of lighting and light-signalling devices, consolidated up to Supplement 3 to the 09 series](https://eur-lex.europa.eu/eli/reg/2026/2595) (accessed 2026-12-26).
2. UNECE. [Addendum 47 — UN Regulation No. 48, Revision 13, including Annex 13 automatic switching conditions dipped-beam headlamps](https://unece.org/sites/default/files/2025-04/R048r13e_0.pdf) and [R48 Rev.13 Annex 13 PDF](https://unece.org/sites/default/files/2024-12/R048r13e.pdf) (accessed 2026-12-26).
3. UNECE. [Addendum 122 — UN Regulation No. 123, Revision 2 — Amendment 9, paragraphs 5.7, 5.9, 5.11.2 and Annex 10](https://unece.org/sites/default/files/2021-12/R123r2am9e.pdf) (accessed 2026-12-26).
4. ISO. [ISO 26262-4:2018 — Road vehicles, functional safety, product development at the system level](https://www.iso.org/standard/68386.html) (accessed 2026-12-26).
5. ISO. [ISO 26262-6:2018 — Road vehicles, functional safety, product development at the software level](https://www.iso.org/standard/68388.html) and [ISO 26262-9:2018 — Clause 5.4.9 and Table 1](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) (accessed 2026-12-26).
6. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [AUTOSAR_CP_SWS_SecureOnboardCommunication R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
7. AUTOSAR. [AUTOSAR_CP_SWS_E2ELibrary R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) and [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) (accessed 2026-12-26).
8. AUTOSAR. [AUTOSAR_CP_SWS_RTE R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf) (accessed 2026-12-26).
9. ISO. [ISO 14229-1:2026 — Unified diagnostic services (UDS) application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-26).
10. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
11. ISO. [ISO 16750-2:2023 — Road vehicles, environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
12. ISO. [ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF)](https://www.iso.org/standard/69706.html) (accessed 2026-12-26).
13. Low-Iq automotive electronics design references: [low quiescent-current design note SSZT115](https://www.ti.com/lit/ta/sszt115/sszt115.pdf), [SLVAFN1 low-Iq sleep reference](https://www.ti.com/document-viewer/lit/html/SLVAFN1/GUID-5E54AC1F-2A51-466F-A622-F98558154571), [NHTSA TSB 2016076/13 whole-vehicle sleep reference](https://static.nhtsa.gov/odi/tsbs/2026/MC-11027254-0001.pdf) (accessed 2026-12-26).
14. United Nations. [UN Regulation No. 149 — Uniform provisions concerning the approval of road illumination devices (lamps) and systems for power-driven vehicles, UN Treaty Series](https://treaties.un.org/doc/Publication/MTDSG/Volume%20I/Chapter%20XI/XI-B-16-149.en.pdf) and [Addendum 148 — R149 Amendment 6](https://unece.org/sites/default/files/2024-02/R149am6e.pdf) (accessed 2026-12-26).
15. SAE. [SAE J3069 — Adaptive Driving Beam](https://www.sae.org/standards/j3069_201606-adaptive-driving-beam) and [Federal Register 2022-02451 — FMVSS 108 ADB final rule](https://www.federalregister.gov/documents/2022/02/22/2022-02451/federal-motor-vehicle-safety-standards-lamps-reflective-devices-and-associated-equipment-adaptive) (accessed 2026-12-26).
16. ISO/SAE. [ISO/SAE 21434:2021 — cybersecurity engineering](https://www.iso.org/standard/70918.html), EUR-Lex. [UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) and UNECE. [ECE/TRANS/WP.29/2025/142 — UN R156 01 series](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) (accessed 2026-12-26).
17. ISO. [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7 sample text](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [UDSonLIN timing reference (N_As 1000 ms)](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) · [sibling ECU-BD-HLD-L](./ecu-bd-hld-l.md).

