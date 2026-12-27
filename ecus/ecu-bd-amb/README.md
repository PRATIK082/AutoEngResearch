# ECU-BD-AMB ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-amb.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-amb.md).

# ECU-BD-AMB — Ambient Lighting Controller: Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-BD-AMB` · **Canonical name:** Ambient Lighting Controller · **Domain:** D4 Body, Comfort & Lighting (`ECU-BD-*`)  
**Level chain:** DOM / SYS.1 / SYS.2 / HWE / SWE.1 / SWE.2 / SWE.3 / SWE.4  
**Input provenance:** `WEB-B` (canonical catalogue row) · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Parent:** [book/01d-domain-ecu-vmodel/README.md](../README.md)  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md)

**Conformance intent.** This dossier derives one canonical logical ECU function from the 153-ID catalogue into use cases, all 8 mandatory requirement types, an ASPICE V-Model chain with paired test plans, four AUTOSAR Classic software components and their module/coding contracts, DTC/UDS behaviour, and a standards-based reality cross-check. All cycle times, currents, colour/intensity resolutions, thresholds, DTC hex values and DID/RID numbers are *(illustrative)* or *(assumption)* unless explicitly tied to a numbered reference in `## References`. Local-only tooling (`specify`, `spec-kit-v-model`, `.opencode/`, `.specify/`, `Task.md`, agent playbook) is referenced only as plain code, never as a link.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-BD-AMB` is the **cabin ambient lighting function**: it coordinates RGB light-guide strips, door and dashboard accent zones, theme selection and drive-mode synchronisation over LIN. It is a **logical QM ECU function hosted in `ZCU-FL`**, with persistent LIN RGB LED driver nodes that execute colour mixing and constant-current actuation *[Ref 3, Ref 13]*. Because the function is quality-managed rather than safety-critical, its architectural duty is **freedom from interference (FFI)** with ASIL B partitions sharing the same `ZCU-FL` MCU, power and LIN resources, plus local overcurrent/thermal protection of LED strips. It never commands exterior lighting, restraint systems or driver-visible safety tell-tales.

| Property | Value | Basis |
|---|---|---|
| Catalogue row | `ECU-BD-AMB`, Ambient Lighting Controller, `WEB-B`, `ZCU-FL`, `S32K3`, `LIN`, `QM`, `ZCU` | [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; [D4 domain](../domains/04-body-comfort-lighting.md) §6 |
| Host / SoC class | `ZCU-FL` zonal MCU; catalogue `S32K3`-class MCU plus LIN RGB LED driver nodes with constant-current channels *(illustrative selection)* | Catalogue SoC class *(illustrative)* |
| Stack | AUTOSAR Classic Platform R24-11: RTE/VFB, Com/PduR/LinIf, LIN 2.2A / ISO 17987 commander with checksum + counter, Dem/FiM/Dcm/NvM/WdgM, UDSonLIN *[Ref 4, Ref 5, Ref 7, Ref 8]* | Standard-based |
| Safety target | **QM** *(catalogue)*; no ISO 26262 safety goal derived at ECU level, but QM-to-ASIL FFI, watchdog supervision and hardware eFuse/overtemperature cut-off required at the shared zone boundary *(assumption)*; ISO 21448:2022 SOTIF not applicable to non-safety interior accent lighting | [Ref 6, Ref 12], web-evidence G-02 |
| Power envelope | 12 V nominal, ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start, -14 V / 60 s reverse polarity *[Ref 9]*; full ambient strip set 18 W peak *(illustrative)*; parked quiescent target <100 µA per 12 V ECU *(sourced target)*, RGB driver standby <10 µA *[Ref 10]* | [Ref 9, Ref 10], rest *(illustrative)* |
| Thermal envelope | LED strip ambient -30 to 85 degC; RGB driver junction up to 110 degC with derate from 95 degC and cut at 110 degC *(illustrative)* | *(illustrative)* |
| Timing envelope | LIN 19.2 kbit/s *(illustrative)*, 50 ms theme command slot, 150 ms frame timeout, 20 ms fade tick; colour resolution 16,383 colours and 1,023 intensity levels *(sourced public ambient-lighting reference design)* *[Ref 13]*; wake qualification 10 ms, sleep delay 2–5 s *(assumption)* | [Ref 13], rest *(illustrative)* / *(assumption)* |

### 1.1 Placement gate decision G1–G5

| Gate | Canonical decision rule | Application to `ECU-BD-AMB` |
|---|---|---|
| **G1** | ASIL-D / FTTI under 20 ms / direct fail-safe actuator loop → `EDGE-LOCAL` or `SAFETY-ISLAND` | **Not applicable.** QM function with no safety FTTI; only hardware thermal/overcurrent cut-off at the LED node *(assumption)*. |
| **G2** | Regional I/O, power distribution, local actuation, high channel count → `ZCU-<POS>` | **Governing gate.** Cabin LIN channel, eFuse group, theme NVM and diagnostic gateway reside in `ZCU-FL`. |
| **G3** | Fusion, optimisation, graphics, OTA orchestration → `HPC-*` | **Client only.** Drive-mode selection, user HMI and signed OTA campaign run on `HPC-CENTRAL` / `ECU-IF-CDC`; the ECU consumes themed commands. |
| **G4** | Redundancy, portability, failover → `SHARED` | **Limited.** No failover required for comfort; peer `ECU-BD-IL` shares interior luminance policy and load-shed arbitration only *(assumption)*. |
| **G5** | Certified supplier black box → retain `EDGE-LOCAL` | **Not used.** LIN RGB driver node is an intelligent actuator with documented HSI and hardware safe state. |

**Gate path:** `G2` primary; `G3` command producer; `G4` comfort-only shed coordination; `G1`/`G5` unused. Matches canonical `G2` in [D4 domain](../domains/04-body-comfort-lighting.md) §6.

### 1.2 Variant applicability

| Variant | Applicability of `ECU-BD-AMB` | Configuration delta *(assumption)* |
|---|---|---|
| `VAR-CEV-001` | Dashboard and front-door accent strips only; drive-mode theme sync | 4 LIN RGB nodes; reduced channel count; welcome fade enabled |
| `VAR-PSUV-001` | Full cabin perimeter, rear-door and footwell RGB zones, multi-theme profiles | 8 LIN RGB nodes; 16,383-colour mixing; drive-mode and door-ajar coordination *(assumption: door-ajar dim only)* |
| `VAR-CVAN-001` | Dashboard accent only; reinforced thermal duty for 24 V option | 24 V eFuse trip curve; theme count reduced; welcome fade disabled |

Variant coding is authenticated NVM with CRC and monotonic version; invalid CRC disables ambient outputs and reports `B2219-09` *(illustrative)*.

---

## 2. Use-Case Catalogue (`UC-AMB-*`)

Budgets, counts and currents are *(illustrative)* unless a reference is given. Trace anchors use canonical D4 IDs.

| ID | Use case | Trigger / preconditions | Lead actors | ASIL *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-AMB-01` | Driver theme selection and RGB colour mixing | HMI theme request; KL15 RUN or welcome wake | `HPC-CENTRAL`, `ECU-IF-CDC`, `ZCU-FL`, `ECU-BD-AMB` | QM | Gamma-corrected RGB mix at 16,383 colours and 1,023 intensity levels *[Ref 13]*, sent over LIN with checksum + counter | `REQ-BD-AMB-THEME`, [Ref 13] |
| `UC-AMB-02` | Drive-mode and door-event synchronisation | Drive-mode change, door ajar, unlock or crash event | `HPC-CENTRAL`, `ECU-BD-DOOR`, `ECU-BD-AMB` | QM | Smooth fade tick 20 ms *(illustrative)*; crash/hazard overrides ambient to off or warning colour per OEM policy *(assumption)* | `REQ-BD-THEME-SYNC`, `UC-BD-22` |
| `UC-AMB-03` | Welcome fade and parked low-Iq sleep | IG off, valid unlock, no activity after sleep delay | `ECU-BD-PEPS`, `ECU-BD-IL`, `ECU-BD-AMB` | QM | Welcome ramp then LIN go-to-sleep; parked <100 µA per 12 V ECU *(sourced target)* | `REQ-BD-PT-004`, [Ref 10] |
| `UC-AMB-04` | LED open/short, thermal derate and crank shed | LED channel fault, junction rise, ISO 16750-2 crank dip | `ECU-EN-EFUSE`, `ECU-EN-PWR`, `ECU-BD-AMB` | QM | Per-channel derate or cut-off, DTC snapshot, shed ack; zero effect on ASIL partitions | `REQ-BD-DI-003`, [Ref 9] |
| `UC-AMB-05` | Diagnostics, EOL calibration and signed rollback | Authorised tester via DoIP/UDS; signed OTA campaign | `ECU-SY-DCM`, `ECU-SY-OTA`, `ZCU-FL` | QM / security-critical | `0x27`/`0x29` gated `0x2E` theme/coding and `0x31` RGB channel learn; UDSonLIN `0x3C`/`0x3D`; RXSWIN verified on rollback | `REQ-BD-DI-004`, `REQ-BD-SE-003` |

---

## 3. Mandatory Requirement Types (8 types, 24 rows)

Every row uses the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical D4 ID. Unsourced numeric values are *(illustrative)* / *(assumption)*; sourced values cite `[Ref n]`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AMB-FN-001` | SYS.2 | On a valid `RgbTheme` command the ECU shall compute gamma-corrected R/G/B setpoints and publish per-zone intensity frames to addressed LIN RGB nodes, preserving zone order and fade continuity. | Consistent cabin ambience across zones | QM / P1 | `REQ-BD-AMB-THEME`, [Ref 13] | LIN bus trace plus optical colour bench | `UC-AMB-01` |
| `REQ-AMB-FN-002` | SWE.1 | The ECU shall synchronise theme transitions with drive-mode, door-ajar and welcome events using bounded fade ramps and shall never assert a safety tell-tale or exterior lamp command. | Protect functional separation from safety functions | QM / P1 | `REQ-BD-THEME-SYNC`, `REQ-BD-SF-003` | HMI SiL plus interface boundary audit | `UC-AMB-02`, `UC-AMB-03` |
| `REQ-AMB-FN-003` | SWE.1 | The ECU shall support an explicit off state and shall turn all ambient channels off on crash or emergency override request from `ECU-BD-BCM` *(assumption)*. | Avoid cabin distraction after crash | QM / P2 | `REQ-BD-IL-DIM`, `UC-BD-22` | Crash-signal HIL | `UC-AMB-02` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AMB-PT-001` | SYS.2 | LIN 2.2A / ISO 17987 channel shall run at 19.2 kbit/s *(illustrative)* with 50 ms theme slots, 150 ms frame timeout and 20 ms fade tick; colour resolution shall support 16,383 colours and 1,023 intensity levels *[Ref 13]*. | Deterministic smooth colour actuation | QM / P2 | `REQ-BD-IF-003`, [Ref 3, Ref 13] | Bus schedule timing and colour-resolution check | `UC-AMB-01` |
| `REQ-AMB-PT-002` | SWE.2 | Parked quiescent current of the `ECU-BD-AMB` path shall target <100 µA per 12 V ECU *(sourced target)* with RGB node standby <10 µA, verified by LV 124 E-19 after 2 h soak; wake on LIN 250 µs–5 ms pulse. | Prevent battery drain and respect normative LIN wake | QM / P0 | `REQ-BD-PT-004`, [Ref 2, Ref 10] | Sleep-current bench and LIN wake-pulse test | `UC-AMB-03` |
| `REQ-AMB-PT-003` | SWE.3 | RGB channel update latency from RTE runnable to LIN frame transmission shall be under 40 ms *(illustrative)* and theme ramp shall be bounded to <=2 s for full-scale change *(illustrative)* to avoid flicker. | Flicker-free user experience | QM / P2 | `REQ-BD-IF-003`, [Ref 13] | Oscilloscope and camera flicker capture | `UC-AMB-01`, `UC-AMB-02` |

### 3.3 Safety requirements (ISO 26262 — QM with FFI controls)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AMB-SF-001` | SYS.1 | No ISO 26262 safety goal is allocated to `ECU-BD-AMB` (QM classification); the zone integration safety concept shall nevertheless bound this function's power, CPU and bus influence so it cannot violate ASIL B exterior-lighting or restraint partitions *(assumption)*. | FFI and dependent-failure control at shared ZCU boundary | QM / ASIL B FFI interface / P0 | `REQ-BD-SF-003`, [Ref 6, Ref 12] | FFI analysis, timing partition and eFuse isolation test | `UC-AMB-04` |
| `REQ-AMB-SF-002` | SYS.2 | TSR (interface-level): any RGB node short circuit, overtemperature or stuck-dominant LIN line shall be isolated by the smart eFuse or LIN driver current limit without disturbing `ZCU-FL` ASIL B power rails or CAN FD communication. | Prevent cascading power or bus failure | QM / ASIL B FFI interface / P0 | `REQ-BD-SF-004`, `REQ-BD-EN-003` | Short-circuit and bus-dominant fault injection | `UC-AMB-04` |
| `REQ-AMB-SF-003` | SWE.1 | SSR: QM ambient runnables shall execute in a time-protected non-ASIL partition with bounded WCET, static buffers and watchdog supervision; no ambient SWC shall write to ASIL B lamp or restraint ports. | Spatial and temporal partitioning per ISO 26262 Part 6 practice | QM / FFI interface / P1 | `REQ-BD-SF-003`, [Ref 5, Ref 6] | OS partition test plus static-call audit | `UC-AMB-02`, `UC-AMB-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AMB-SE-001` | SYS.2 | `RgbTheme` and `AmbientLampCmd` CAN FD / SOME/IP commands shall carry E2E Profile 2 CRC, counter and Data-ID; malformed or replayed frames shall be ignored without altering current theme and logged as a security event. | Prevent spoofed cabin control and bus flood | Security-critical / P2 | `REQ-BD-SE-002`, `REQ-BODY-SYS-021`, [Ref 4] | CRC/counter injection and replay HIL | `UC-AMB-01` |
| `REQ-AMB-SE-002` | SWE.1 | `0x2E` writes to theme profiles, RGB calibration and NAD coding, plus `0x31` EOL routines, shall require `0x27` SecurityAccess or `0x29` Authentication first; keys and anti-rollback counters reside in HSM-backed storage. | Align with UDS access control and UN R156 SUMS | Security-critical / P1 | `REQ-BD-SE-003`, `REQ-BODY-SYS-028`, [Ref 7, Ref 14] | Negative-response and rollback test | `UC-AMB-05` |
| `REQ-AMB-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation and LIN NAD spoofing; OTA rollback shall verify per-approval RXSWIN and preserve authenticated theme coding. | Bound diagnostic and update attack surface | Security-critical / P1 | `REQ-BD-SE-004`, [Ref 14] | Fuzz test on DoIP and LIN NAD plus rollback trial | `UC-AMB-05` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AMB-DI-001` | SYS.2 | The ECU shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*, and UDSonLIN `0x3C`/`0x3D` with N_As 1000 ms *(standard)* routed through the ZCU gateway. | Common EOL and service diagnostic baseline | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002`, [Ref 7, Ref 15] | UDS conformance and UDSonLIN multi-frame test | `UC-AMB-05` |
| `REQ-AMB-DI-002` | SWE.1 | On LED channel open/short, overcurrent, overtemperature or LIN timeout the ECU shall store a DTC with snapshot of battery voltage, driver temperature, per-channel current bitmap and active theme ID *(illustrative)*. | Field root cause and channel isolation | QM / P1 | `REQ-BD-DI-003`, [Ref 7] | Fault injection plus DTC snapshot check | `UC-AMB-04` |
| `REQ-AMB-DI-003` | SWE.3 | `0x31` RoutineControl shall cover RGB channel open/short test, gamma-table CRC check and fade learn, storing pass/fail plus CRC in NVM; actuator routines are inhibited when vehicle speed exceeds 5 km/h *(illustrative)*. | Traceable EOL calibration with road-safety interlock | QM / P1 | `REQ-BD-DI-004`, [Ref 7] | EOL HIL plus speed-inhibit test | `UC-AMB-05` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AMB-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` *(assumption)* and set LIN node count, channel map and permitted themes; invalid CRC turns ambient outputs off. | One binary family across variants | QM / P1 | `REQ-BD-CF-001`, `REQ-BODY-SYS-028` | Variant matrix HIL plus NVM CRC corruption | `UC-AMB-05` |
| `REQ-AMB-CF-002` | SWE.2 | Market coding shall select maximum cabin luminance policy and 12 V or 24 V eFuse trip curves without modifying source code; LIN NADs and LDF schedules shall be variant-generated. | Policy by data, not forks | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-003` | Market-variant bench plus LDF check | `UC-AMB-04` |
| `REQ-AMB-CF-003` | SWE.3 | Gamma table, derate curve, fade slope and theme palettes shall be CRC-protected calibration sets with independent default-to-off values on invalid NVM. | Deterministic behaviour under corrupt calibration | QM / P1 | `REQ-BD-CF-004`, `REQ-BD-EN-003` | Calibration-corruption fault injection | `UC-AMB-04` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AMB-IF-001` | SYS.2 | `RgbTheme`, `AmbientLampCmd`, `DriveModeState`, `WelcomeEvent` and `ShedCommand` shall arrive over CAN FD / SOME-IP gateway via `ZCU-FL` with little-endian byte order and E2E Profile 2 CRC, counter and Data-ID *(illustrative)*. | Protected deterministic command transport | QM / P2 | `REQ-BD-IF-001`, [Ref 4] | Bus trace plus E2E fault injection | `UC-AMB-01`, `UC-AMB-02` |
| `REQ-AMB-IF-002` | SWE.2 | Local LIN 2.2A / ISO 17987 channel to RGB responder nodes shall use 19.2 kbit/s *(illustrative)*, 8-byte frames with enhanced checksum plus payload counter, unique NADs and UDSonLIN `0x3C`/`0x3D`; diagnostic frames use classic checksum *[Ref 2, Ref 3, Ref 15]*. | Low-cost deterministic LED actuator bus | QM / P2 | `REQ-BD-IF-003`, [Ref 15] | LIN schedule timing and checksum injection | `UC-AMB-01`, `UC-AMB-05` |
| `REQ-AMB-IF-003` | SWE.1 | The ECU shall publish `AmbientStatus`, `AmbientFaultBitmap` and `ShedAck` to `ECU-BD-BCM` and `HPC-CENTRAL` over E2E CAN FD / SOME-IP gateway with a 200 ms *(illustrative)* heartbeat; it shall not publish any ASIL B lamp or restraint signal. | Closed-loop status with strict interface boundary | QM / P1 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Gateway SiL heartbeat and interface audit | `UC-AMB-02`, `UC-AMB-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AMB-EN-001` | HWE | Zone and RGB node electronics shall survive ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start and -14 V / 60 s reverse polarity; LV 124 Part I E-01..E-23 and CISPR 25 / ISO 11452 / UN R10 EMC qualification apply separately. | 12 V vehicle electrical and EMC stress survival | QM / P0 | `REQ-BD-EN-001`, `REQ-BD-EN-002`, [Ref 9] | ISO 16750-2 bench plus EMC chamber | `UC-AMB-04` |
| `REQ-AMB-EN-002` | HWE | RGB driver shall derate per-channel constant current on junction rise and cut off at 110 degC *(illustrative)*; smart eFuse with I2t wire protection and analog current sense shall isolate a shorted strip without affecting ASIL B eFuse groups. | Prevent LED damage and harness overheating | QM / FFI interface / P1 | `REQ-BD-EN-003`, [Ref 11] | Thermal chamber plus short-circuit bench | `UC-AMB-04` |
| `REQ-AMB-EN-003` | SYS.2 | During cold-crank dip the zone shall shed ambient lighting before exterior lights and restraint paths; parked state shall meet <100 µA per 12 V ECU *(sourced target)* with RGB driver standby <10 µA and LIN go-to-sleep *[Ref 2, Ref 10]*. | Preserve start capability and stand-time battery | QM / P0 | `REQ-BD-EN-004`, `REQ-BD-PT-004`, [Ref 10] | Crank-profile HIL plus LV 124 E-19 sleep measurement | `UC-AMB-03`, `UC-AMB-04` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Development chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | ID | Work product / design statement | Paired test artifact | Verification focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-AMB-001` | Cabin ambience, theme personalisation and drive-mode synchronisation intent across variants | `ATP-AMB-001` (Acceptance Test Plan) | User comfort acceptance, variant coverage, no safety interface violation | `REQ-BD-AMB-THEME`, `REQ-BD-THEME-SYNC` | **Status**: Approved |
| `SYS.1` | `SYS1-AMB-001` | QM classification record and FFI envelope toward `ZCU-FL` ASIL B partitions *(assumption)* | `ATP-AMB-002` (Integration Acceptance Plan) | FFI evidence, crash-off behaviour, power isolation | `REQ-AMB-SF-001`, [Ref 6, Ref 12] | **Status**: Approved |
| `SYS.2` | `SYS2-AMB-001` | Allocation to `ZCU-FL`, LIN RGB responder nodes, eFuse group and QM/ASIL partition boundary | `STP-AMB-001` (System Integration Test Plan) | Bus fault injection, shed failover, timing budget | `REQ-AMB-SF-002`, `REQ-AMB-PT-001` | **Status**: Approved |
| `HWE` | `HWE-AMB-001` | RGB constant-current driver, LED strips, eFuse, LIN transceiver, thermal sensor | `STP-AMB-002` (Hardware Integration Test Plan) | ISO 16750-2, thermal derate, short circuit, LV 124 E-19 | `REQ-AMB-EN-001`, `REQ-AMB-EN-002` | **Status**: Approved |
| `SWE.1` | `SWE1-AMB-001` | Software requirements and QM FFI constraints: theme gating, fade limits, no ASIL writes | `ITP-AMB-001` (SW Requirements Verification / Integration Plan) | Requirements review, E2E gating, call-boundary audit | `REQ-AMB-FN-002`, `REQ-AMB-SF-003`, [Ref 5] | **Status**: Approved |
| `SWE.2` | `SWE2-AMB-001` | AUTOSAR CP SWC partition, RTE/VFB ports, OS tasks, LIN schedule | `ITP-AMB-002` (Software Integration Test Plan) | Timing partition test, RTE integration, bus trace | `REQ-AMB-IF-001`, `REQ-AMB-IF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-AMB-001` | Module detailed design: runnables, fade state machine, gamma map, return codes | `UTP-AMB-001` (Unit Test Plan) | Branch/MC/DC coverage, fault injection, boundary values | `REQ-AMB-PT-003`, `REQ-AMB-DI-003` | **Status**: Approved |
| `SWE.4` | `SWE4-AMB-001` | MISRA C:2025 / CERT C constructs: static allocation, bounded loops, E2E guard before LIN write | `UTP-AMB-002` (Unit Verification Report) | Static analysis, compiler checks, unit fault injection | `REQ-AMB-SF-003`, [Ref 5] | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

Plain-code tool references only: `specify`, `spec-kit-v-model` v0.7.2, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `Implements`-directive guard.

| Artifact ID | Content | Gate / bidirectional link | Verification | Status |
|---|---|---|---|---|
| `HAZ-AMB-001` | QM classification rationale, FFI and dependent-failure analysis with ASIL B `ZCU-FL` partitions; no ISO 26262 safety goal allocated *(assumption)* | Feeds `SYS1-AMB-001` FFI envelope and `SYS2-AMB-001` TSR-equivalent interface constraints | FFI review with zone safety architect | **Status**: Approved |
| `SYS-AMB-001` | System requirements and integration constraints for `ECU-BD-AMB` | Traces `DOM-AMB-001` → `HWE-AMB-001` / `SWE1-AMB-001` | System review plus `STP-AMB-001` | **Status**: Approved |
| `ARCH-AMB-001` | AUTOSAR CP SWC architecture and HSI | Realises `SWE2-AMB-001`; `**Implements**: REQ-AMB-IF-001, REQ-AMB-IF-002` | `ITP-AMB-002` | **Status**: Approved |
| `MOD-AMB-001`..`004` | Module design per SWC in Section 6 | Realises `SWE3-AMB-001`; `**Implements**: REQ-AMB-FN-001..003, REQ-AMB-DI-002..003` | `UTP-AMB-001` | **Status**: Approved |
| `TRACE-AMB-001` | Bidirectional traceability matrix DOM ↔ SYS.1 ↔ SYS.2 ↔ HWE ↔ SWE.1..SWE.4 | Covers all 24 requirement rows and all 8 paired test plans | Coverage check at every gate | **Status**: Approved |

### 4.3 Functional / safety / non-functional chain summary

| Chain | Level progression | Verification anchor |
|---|---|---|
| Functional / algorithmic | `SYS.1` theme availability → `SYS.2` RGB zone arbitration → `SWE.1` fade and event predicates → `SWE.3` runnable state machines → `SWE.4` guarded LIN writes | `ATP-AMB-001`, `ITP-AMB-001`, `UTP-AMB-001` |
| FFI / safety interface | `SYS.1` QM + FFI envelope → `SYS.2` eFuse and partition isolation → `SWE.1` non-ASIL timing bounds → `SWE.3` watchdog and buffer guards → `SWE.4` defensive checks | `ATP-AMB-002`, `HAZ-AMB-001`, `UTP-AMB-002` |
| Non-functional / interface | `SYS.1` µA sleep and crank shed → `SYS.2` CAN FD/LIN checksum+counter → `SWE.1` 50/150/200 ms budgets *(illustrative)* → `SWE.3` static buffers → `SWE.4` MISRA checks | `STP-AMB-001`, `ITP-AMB-002` |
| Hardware and domain | `DOM` cabin ambience → `SYS.1` QM FFI policy → `SYS.2` `ZCU-FL` placement G2 → `HWE` RGB driver/eFuse/thermal HSI | `STP-AMB-002`, [Ref 9, Ref 10, Ref 13] |

---

## 5. ECU-Level Architecture and Working Views

### Diagram 1 — Block architecture (DOM / SYS.2 / HWE)

Traces `SYS1-AMB-001`, `SYS2-AMB-001`, `HWE-AMB-001` and `REQ-AMB-IF-001`.

```mermaid
flowchart TD
  subgraph G3["G3 producers"]
    CENT["HPC-CENTRAL cabin HMI coding and OTA"]
    CDC["ECU-IF-CDC infotainment theme UI"]
    BCM["ECU-BD-BCM power mode and shed authority"]
    DOOR["ECU-BD-DOOR door ajar and welcome event"]
  end
  subgraph ZFL["G2 ZCU-FL QM partition and FFI boundary"]
    CANFD["CAN FD and SOME-IP gateway E2E Profile 2"]
    RTE["AUTOSAR RTE VFB and OS scheduling"]
    SWC1["SWC-BD-RGB-MIX colour and gamma mixer"]
    SWC2["SWC-BD-THEME-SYNC event and fade coordinator"]
    SWC3["SWC-BD-LED-DRIVE channel supervisory driver"]
    SWC4["SWC-BD-DIAG faults diagnostics and sleep"]
    LIN["LIN commander channel and UDSonLIN gateway"]
    EFUSE["Smart eFuse ambient group and current sense"]
    ASIL["Isolated ASIL B partitions exterior lighting and restraint"]
  end
  subgraph NODES["Persistent LIN RGB responder nodes"]
    RGB1["Dashboard and door RGB constant-current strips"]
    RGB2["Footwell and perimeter RGB strips"]
    NTC["NTC thermal sensors and channel current ADC"]
  end
  CENT --> CANFD
  CDC --> CANFD
  BCM --> CANFD
  DOOR --> CANFD
  CANFD --> RTE
  RTE --> SWC1
  RTE --> SWC2
  RTE --> SWC4
  SWC2 --> SWC1
  SWC1 --> SWC3
  SWC4 --> SWC3
  SWC3 --> LIN
  LIN --> RGB1
  LIN --> RGB2
  EFUSE --> RGB1
  EFUSE --> RGB2
  NTC --> LIN
  SWC4 --> EFUSE
  SWC4 --> CANFD
  ASIL -.->|"FFI boundary no shared ports"| RTE
  EFUSE -.->|"independent power group"| ASIL
```

### Diagram 2 — Power and signal path with FFI isolation topology (HWE / G2)

Traces `REQ-AMB-SF-001`, `REQ-AMB-SF-002`, `REQ-AMB-EN-003`.

```mermaid
flowchart LR
  KL30["KL30 battery rail"] --> SBC["Low-Iq SBC and LIN wake"]
  SBC --> MCU["ZCU-FL QM ambient partition"]
  KL30 --> EFAMB["Ambient eFuse with I2t and sense"]
  KL30 --> EFASIL["Separate ASIL B lighting eFuse"]
  EFAMB --> LINNODE["LIN RGB LED responder"]
  MCU -->|"LIN 19.2 kbit/s and counter"| LINNODE
  LINNODE --> STRIP["RGB LED light guides"]
  STRIP --> NTC["NTC and current sense"]
  NTC --> LINNODE
  LINNODE -->|"checksum and counter"| MCU
  COMP["Hardware overtemperature and short cut-off"] -->|"local isolate"| LINNODE
  MCU -->|"shed ack only"| BCM["ECU-BD-BCM crank shed"]
  EFASIL --> ASIL["ASIL B exterior lighting unaffected"]
```

### Diagram 3 — Functional decision flow and safe-state branch (FR / ALG)

Realises `REQ-AMB-FN-001`, `REQ-AMB-FN-002`, `REQ-AMB-SF-002`, `REQ-AMB-EN-003`.

```mermaid
flowchart TD
  CMD["Receive RgbTheme DriveMode Welcome and ShedCommand"] --> E2E{"E2E CRC counter Data-ID valid"}
  E2E -->|"Invalid"| HOLD["Hold last safe theme or off and log event"]
  E2E -->|"Valid"| CRASH{"Crash or emergency off request"}
  CRASH -->|"Yes"| OFF["Force all ambient channels off"]
  CRASH -->|"No"| SHED{"Crank shed or parked sleep active"}
  SHED -->|"Yes"| OFF
  SHED -->|"No"| THERM{"NTC and eFuse current within limits"}
  THERM -->|"No"| DERATE["Derates or isolate channel and report DTC"]
  THERM -->|"Yes"| MIX["Gamma-correct RGB mix and bounded fade"]
  MIX --> LIN["Publish LIN frames with checksum and payload counter"]
  LIN --> FB["Read per-channel current and NTC feedback"]
  FB --> CONF{"Two consecutive frames confirm"}
  CONF -->|"No"| DIAG["Report Dem DTC snapshot"]
  CONF -->|"Yes"| PUB["Publish AmbientStatus and AmbientFaultBitmap"]
  HOLD --> DIAG
  OFF --> PUB
  DERATE --> DIAG
  DIAG --> PUB
```

### Diagram 4 — Interaction sequence: theme sync, LIN failure and diagnostics (SYS.2 / SWE.2)

Realises `REQ-AMB-PT-001`, `REQ-AMB-SE-001`, `REQ-AMB-DI-002`.

```mermaid
sequenceDiagram
  participant HMI as HPC-CENTRAL theme HMI
  participant ZCU as ZCU-FL CAN FD gateway
  participant SYNC as SWC-BD-THEME-SYNC
  participant MIX as SWC-BD-RGB-MIX
  participant NODE as LIN RGB responder
  participant DIAG as SWC-BD-DIAG
  HMI->>ZCU: RgbTheme E2E Profile 2 CRC counter Data-ID
  ZCU->>SYNC: RTE theme with E2E status
  SYNC->>SYNC: Check drive mode door ajar and crash veto
  alt E2E valid and power mode RUN
    SYNC->>MIX: Target RGB and fade slope
    MIX->>NODE: LIN RGB frame with enhanced checksum and counter
    NODE-->>MIX: Channel current NTC and Response_Error
    MIX-->>ZCU: AmbientStatus nominal
  else Channel short or LIN 150 ms timeout
    NODE-->>SYNC: Response_Error or missing frame
    SYNC->>DIAG: Report ambient channel Dem event
    DIAG->>NODE: Isolate eFuse channel and preserve ASIL B rails
    DIAG->>ZCU: B2219 DTC snapshot
  end
```

### Diagram 5 — Operational state machine (SWE.3)

Realises `REQ-AMB-EN-003`, `REQ-AMB-FN-002`, `REQ-AMB-PT-002`.

```mermaid
stateDiagram-v2
  state "PARKED_ULTRA_LOW" as PARKED
  state "INIT_AND_SELFTEST" as INIT
  state "ACCESS_STANDBY" as STANDBY
  state "THEME_IDLE" as IDLE
  state "FADE_TRANSITION" as FADE
  state "WELCOME_RAMP" as WELCOME
  state "THERMAL_DERATE" as DERATE
  state "LIMP_OFF_SAFE" as LIMP
  state "SERVICE_CALIBRATION" as SERVICE
  [*] --> PARKED
  PARKED --> INIT: LIN wake 250 us to 5 ms or local switch
  INIT --> STANDBY: Wake qualified within 10 ms
  STANDBY --> IDLE: Power mode RUN and coding CRC valid
  INIT --> LIMP: Coding CRC or self-test failure
  IDLE --> FADE: RgbTheme or drive-mode change
  FADE --> IDLE: Fade complete and channels confirmed
  IDLE --> WELCOME: Unlock welcome event
  WELCOME --> IDLE: Welcome delay elapsed
  IDLE --> DERATE: NTC above 95 degC or current limit
  FADE --> DERATE: Thermal limit during transition
  DERATE --> IDLE: Temperature recovered
  DERATE --> LIMP: Cut-out threshold 110 degC
  IDLE --> LIMP: E2E LIN timeout short circuit or crash off
  FADE --> LIMP: Channel fault or crash off
  LIMP --> IDLE: Fault cleared and authenticated reset
  IDLE --> SERVICE: Tester present and speed under 5 km/h
  SERVICE --> IDLE: Routine complete and CRC stored
  SERVICE --> LIMP: Calibration CRC invalid
  IDLE --> STANDBY: IG off and standby timer elapsed
  STANDBY --> PARKED: Sleep delay 2 to 5 s and LIN go-to-sleep
```

### 5.1 Cross-domain signal and service contract

All cycles, timeouts, byte orders and thresholds are *(illustrative)* / *(assumption)* unless a reference is given.

| Signal / service | Producer → consumer | Transport and protection | Cycle / timeout | Safe default |
|---|---|---|---|---|
| `RgbTheme`, `AmbientLampCmd` | `HPC-CENTRAL` / `ECU-IF-CDC` → `ZCU-FL` → `ECU-BD-AMB` | CAN FD / SOME-IP gateway, E2E Profile 2 | 100 ms / 300 ms | Hold last theme or off |
| `DriveModeState`, `WelcomeEvent`, `DoorAjarState` | `HPC-CENTRAL`, `ECU-BD-PEPS`, `ECU-BD-DOOR` → `ECU-BD-AMB` | CAN FD E2E or checksum + counter | 100 ms / 300 ms | No theme transition |
| `ShedCommand`, `CrashOffReq` | `ECU-EN-PWR`, `ECU-BD-BCM` → `ECU-BD-AMB` | CAN FD E2E Profile 2 | Event / 300 ms | All ambient off |
| `RgbSetpoint`, `FadeCmd` | `ECU-BD-AMB` → LIN RGB responders | LIN 2.2A / ISO 17987, 19.2 kbit/s, enhanced checksum + payload counter | 50 ms / 150 ms | Responder hardware off or last safe intensity |
| `AmbientStatus`, `AmbientFaultBitmap`, `ShedAck` | `ECU-BD-AMB` → `ECU-BD-BCM` / `HPC-CENTRAL` | CAN FD E2E Profile 2, SOME/IP via gateway | 200 ms / 500 ms | Report fault; no ASIL B signal published |
| UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` | `ECU-SY-DCM` → `ZCU-FL` and LIN NAD | DoIP + `0x27`/`0x29` gate, UDSonLIN `0x3C`/`0x3D` *[Ref 7, Ref 15]* | P2 50 ms, P2* 5000 ms, S3 5000 ms, N_As 1000 ms *(standard)* | Deny writes, preserve safe state |

### 5.2 Scheduling and resource budget

| OS task / runnable | Period *(illustrative)* | Priority | Partition | WCET budget *(illustrative)* | SWC owner |
|---|---|---|---|---|---|
| `20ms_FadeTick` (fade ramp, event latch) | 20 ms | Medium-Low | QM non-ASIL | 0.8 ms | `SWC-BD-THEME-SYNC` |
| `50ms_RgbMixAndLinTx` (gamma mix, LIN schedule) | 50 ms | Medium-Low | QM non-ASIL | 1.5 ms | `SWC-BD-RGB-MIX`, `SWC-BD-LED-DRIVE` |
| `100ms_CommandInput` (E2E status, shed/crash veto) | 100 ms | Medium-Low | QM non-ASIL | 0.9 ms | `SWC-BD-THEME-SYNC`, `SWC-BD-DIAG` |
| `200ms_DiagAndPublish` (Dem, UDS, status PDU) | 200 ms | Low | QM non-ASIL | 1.8 ms | `SWC-BD-DIAG` |
| Background (NVM, CRC, sleep coordination) | Event | Lowest | QM non-ASIL | 2.0 ms | `SWC-BD-DIAG` |

Flash/RAM budget: 48 KB flash and 14 KB RAM *(illustrative)* in `ZCU-FL` QM partition; static allocation only, no heap; CPU budget capped to protect ASIL B timing partitions.

---

## 6. Per-SWC Detailed Design

Four SWCs implement the domain 04 canonical set (`SWC-BD-RGB-MIX`, `SWC-BD-THEME-SYNC`, `SWC-BD-DIAG`) plus a channel supervisory driver `SWC-BD-LED-DRIVE` *(assumption)*. All cycles, thresholds, currents and DTC/DID/RID numbers in Section 6 are *(illustrative)* / *(assumption)* unless tied to a numbered reference.

### 6.1 `SWC-BD-RGB-MIX` — Gamma-Corrected Colour and Intensity Mixer

**Role / ASIL:** QM. **Status**: Approved · `**Implements**: REQ-AMB-FN-001, REQ-AMB-PT-001, REQ-AMB-CF-003`. AUTOSAR CP: `50ms_RgbMixAndLinTx`, RTE ports `RgbTheme`, `FadeProgress`, `RgbSetpointOut`.

#### Diagram 6 — `SWC-BD-RGB-MIX` block architecture (SWE.2)

```mermaid
flowchart TD
  THEME["RTE RgbTheme and zones"] --> GATE["E2E and variant channel mask gate"]
  GAMMA["CRC-checked gamma calibration table"] --> MIX["RGB and intensity mixer"]
  FADE["Fade progress from theme sync"] --> MIX
  GATE --> MIX
  MIX --> CLAMP["Per-channel current ceiling clamp"]
  CLAMP --> OUT["RTE RgbSetpointOut to LIN"]
```

#### Diagram 7 — `SWC-BD-RGB-MIX` decision flowchart (SWE.3)

```mermaid
flowchart TD
  START["Theme data received"] --> OK{"E2E OK and coding CRC OK"}
  OK -->|"No"| SAFE["Hold last safe theme or all channels off"]
  OK -->|"Yes"| RANGE{"R G B and intensity within calibrated range"}
  RANGE -->|"No"| SAFE
  RANGE -->|"Yes"| GAMMA{"Gamma table CRC valid"}
  GAMMA -->|"No"| DERATE["Use factory default linear table and DTC"]
  GAMMA -->|"Yes"| MIX["Compute gamma-corrected 16 bit channel setpoints"]
  DERATE --> MIX
  MIX --> CLAMP["Clamp to per-channel current ceiling"]
  CLAMP --> OUT["Publish RgbSetpointOut"]
```

#### Diagram 8 — `SWC-BD-RGB-MIX` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant SYNC as SWC-BD-THEME-SYNC
  participant MIX as SWC-BD-RGB-MIX
  participant DRV as SWC-BD-LED-DRIVE
  participant DEM as Dem and FiM
  SYNC->>MIX: RgbTheme and fade progress
  MIX->>MIX: Verify E2E and gamma table CRC
  alt Calibration valid
    MIX->>DRV: Bounded RgbSetpointOut per zone
    DRV-->>MIX: Channel confirmation
  else CRC invalid
    MIX->>DEM: Report B2219-09 with snapshot
    MIX->>DRV: All channels off
  end
```

### 6.2 `SWC-BD-THEME-SYNC` — Drive-Mode, Welcome and Event Coordinator

**Role / ASIL:** QM with FFI obligation. **Status**: Approved · `**Implements**: REQ-AMB-FN-002, REQ-AMB-FN-003, REQ-AMB-SF-003`. AUTOSAR CP: `20ms_FadeTick`, RTE ports `DriveModeState`, `WelcomeEvent`, `CrashOffReq`, `FadeProgress`, `RgbThemeTarget`.

#### Diagram 9 — `SWC-BD-THEME-SYNC` block architecture (SWE.2)

```mermaid
flowchart TD
  MODE["DriveModeState and HMI theme"] --> ARB["Theme priority arbiter"]
  EVENT["Welcome door ajar and crash veto"] --> ARB
  SHED["ShedCommand and power mode"] --> ARB
  ARB --> FADE["Bounded 20 ms fade ramp generator"]
  FADE --> OUT["RTE FadeProgress and RgbThemeTarget"]
  ARB --> SAFE["Crash and shed off branch"]
```

#### Diagram 10 — `SWC-BD-THEME-SYNC` decision flowchart (SWE.3)

```mermaid
flowchart TD
  IN["Receive theme event and power mode"] --> CRASH{"Crash or emergency off"}
  CRASH -->|"Yes"| OFF["All ambient off and no fade"]
  CRASH -->|"No"| SHED{"Crank shed or IG off"}
  SHED -->|"Yes"| OFF
  SHED -->|"No"| EVENT{"Welcome or door ajar event"}
  EVENT -->|"Yes"| PRIO["Apply event priority and bounded ramp"]
  EVENT -->|"No"| MODE["Apply drive-mode theme"]
  PRIO --> LIMIT{"Fade within 2 s full-scale limit"}
  MODE --> LIMIT
  LIMIT -->|"No"| CLIP["Clip slope to limit"]
  LIMIT -->|"Yes"| OUT["Publish FadeProgress and RgbThemeTarget"]
  CLIP --> OUT
```

#### Diagram 11 — `SWC-BD-THEME-SYNC` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant CENT as HPC-CENTRAL
  participant BCM as ECU-BD-BCM
  participant SYNC as SWC-BD-THEME-SYNC
  participant MIX as SWC-BD-RGB-MIX
  CENT->>SYNC: DriveModeState E2E Profile 2
  SYNC->>SYNC: Arbitrate welcome and door-event priority
  alt RUN and no crash veto
    SYNC->>MIX: FadeProgress ramp over bounded 20 ms ticks
  else CrashOffReq or ShedCommand
    BCM->>SYNC: CrashOffReq or crank shed
    SYNC->>MIX: All channels off
  end
```

### 6.3 `SWC-BD-LED-DRIVE` — LIN Channel Supervision and Thermal Guard

**Role / ASIL:** QM with FFI interface. **Status**: Approved · `**Implements**: REQ-AMB-PT-001, REQ-AMB-EN-002, REQ-AMB-SF-002`. AUTOSAR CP: `50ms_RgbMixAndLinTx`, RTE ports `RgbSetpointOut`, `LinRespStatus`, `EFuseCurrent`, `ChannelFaultOut`.

#### Diagram 12 — `SWC-BD-LED-DRIVE` block architecture (SWE.2)

```mermaid
flowchart TD
  SET["RTE RgbSetpointOut"] --> FR["LIN frame builder with checksum and counter"]
  RESP["LIN responder current NTC and Response_Error"] --> MON["Channel and thermal monitor"]
  EFUSE["eFuse current sense and trip"] --> MON
  MON --> GATE["Channel enable and derate gate"]
  FR --> GATE
  GATE --> LIN["LIN commander send"]
  MON --> DEM["Dem channel and thermal events"]
```

#### Diagram 13 — `SWC-BD-LED-DRIVE` decision flowchart (SWE.3)

```mermaid
flowchart TD
  START["Build LIN RGB frame"] --> THERM{"NTC below 95 degC and eFuse nominal"}
  THERM -->|"No"| DERATE["Derates channel duty then isolated off at 110 degC"]
  THERM -->|"Yes"| RESP{"Responder checksum counter and Response_Error OK"}
  RESP -->|"No"| ISO["Isolate channel and report LIN timeout or checksum DTC"]
  RESP -->|"Yes"| SEND["Send LIN frame with enhanced checksum and counter"]
  DERATE --> DEM["Report Dem thermal event"]
  ISO --> DEM
```

#### Diagram 14 — `SWC-BD-LED-DRIVE` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant MIX as SWC-BD-RGB-MIX
  participant DRV as SWC-BD-LED-DRIVE
  participant NODE as LIN RGB responder
  participant EFUSE as Smart eFuse group
  MIX->>DRV: RgbSetpointOut for dashboard and door zones
  DRV->>EFUSE: Read channel current and trip status
  DRV->>NODE: LIN RGB frame with counter and enhanced checksum
  NODE-->>DRV: Channel current NTC Response_Error
  alt Overtemperature or short circuit
    DRV->>EFUSE: Latch-off affected ambient channel only
    DRV->>DRV: Preserve ASIL B eFuse group untouched
  else Channels nominal
    DRV-->>MIX: Channel confirmation
  end
```

### 6.4 `SWC-BD-DIAG` — Fault, Diagnostics, Coding and Sleep Supervisor

**Role / ASIL:** QM. **Status**: Approved · `**Implements**: REQ-AMB-DI-001..003, REQ-AMB-SE-002..003, REQ-AMB-PT-002, REQ-AMB-CF-001`. AUTOSAR CP: Dem/FiM/Dcm/NvM integration, UDSonLIN gateway, RXSWIN readout, parked-current coordination.

#### Diagram 15 — `SWC-BD-DIAG` block architecture (SWE.2)

```mermaid
flowchart TD
  EV["Dem events from RGB sync and drive"] --> FIM["FiM channel inhibition"]
  UDS["DoIP UDS 0x27 or 0x29 gate"] --> DCM["Dcm session and coding handler"]
  DCM --> ROUT["0x31 EOL RGB and gamma routines"]
  DCM --> GW["UDSonLIN 0x3C 0x3D NAD gateway"]
  FIM --> NVM["NvM snapshot CRC coding and RXSWIN"]
  ROUT --> NVM
  GW --> NODE["LIN RGB responders"]
  FIM --> PUB["AmbientFaultBitmap and sleep request"]
```

#### Diagram 16 — `SWC-BD-DIAG` decision flowchart (SWE.3)

```mermaid
flowchart TD
  EV["Fault event or diagnostic request"] --> AUTH{"0x27 or 0x29 authorisation valid"}
  AUTH -->|"No"| NRC["Return NRC 0x33 and log security event"]
  AUTH -->|"Yes"| INTERLOCK{"Speed under 5 km/h for actuator routine"}
  INTERLOCK -->|"No"| NRC2["Return NRC 0x22"]
  INTERLOCK -->|"Yes"| CRC{"Coding gamma and RXSWIN CRC valid"}
  CRC -->|"No"| LIMP["Default-to-off coding and DTC B2219-09"]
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
  participant NODE as LIN RGB responder
  TST->>DCM: 0x29 Authentication APCE
  DCM-->>TST: Positive response and session key
  TST->>DCM: 0x31 RoutineControl RGB channel learn
  DCM->>DCM: Check standstill and CRC
  DCM->>ZCU: UDSonLIN 0x3C routed to RGB NAD
  ZCU->>NODE: 0x3C segmented request
  NODE-->>ZCU: 0x3D learn result
  ZCU-->>DCM: Routed response
  DCM->>DCM: Store pass fail and CRC in NvM
  DCM-->>TST: 0x31 positive response
```

### 6.5 SWE.4 code-level design guard (MISRA C:2025 / CERT C)

QM ambient writes are strictly bounded and cannot address ASIL B ports; static allocation, bounded loops and E2E guard before any LIN frame publication are enforced *(illustrative pattern)*.

```c
/* SWE4-AMB-001: defensive RGB channel guard, MISRA C:2025 / CERT C style */
typedef struct {
    uint16_t red;
    uint16_t green;
    uint16_t blue;
    uint8_t  intensity;
    uint8_t  counter;
} AmbientRgbType;

static uint32_t g_amb_enable_primary;   /* 0xA55A5AA5U = enabled */
static uint32_t g_amb_enable_inverse;   /* 0x5AA5A55AU = inverse */

static boolean AMB_IsSafeEnable(void) {
    return ((g_amb_enable_primary == 0xA55A5AA5U) &&
            (g_amb_enable_inverse == 0x5AA5A55AU));
}

static Std_ReturnType AMB_ApplyRgb(const AmbientRgbType *rgb,
                                   E2E_CheckStatusType e2e_status,
                                   boolean shed_active) {
    Std_ReturnType ret = E_NOT_OK;
    AmbientRgbType safe_rgb = AMB_RGB_OFF_DEFAULT;
    if (rgb == NULL_PTR) {
        Dem_ReportErrorStatus(AMB_DEM_NULL_CMD, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if ((FALSE == shed_active) && (E2E_OK == e2e_status) &&
        (TRUE == AMB_IsSafeEnable()) &&
        (rgb->intensity <= AMB_INTENSITY_MAX)) {
        safe_rgb = *rgb;
    } else {
        Dem_ReportErrorStatus(AMB_DEM_E2E_OR_SHED, DEM_EVENT_STATUS_FAILED);
    }
    /* Bounded fixed-count loop over compiled RGB zones; ASIL B ports never referenced */
    for (uint8_t i = 0U; i < AMB_ZONE_COUNT; ++i) {
        (void)AMB_WriteZone(i, &safe_rgb);
    }
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated Failure Modes, DTC and UDS Matrix

All DTC hex codes, DID/RID numbers and thresholds are *(illustrative)*. DTC status bits, snapshot records and UDS negative responses follow [Ref 7]; UDSonLIN routing follows [Ref 15].

| DTC *(illustrative)* | Failure mode | Detection | Safe reaction | UDS evidence |
|---|---|---|---|---|
| `B2219-00` | Ambient aggregate failure | Aggregated QM fault | Affected channels off | `0x19 0x02`, `0x22 0xF190` |
| `B2219-01` | Theme E2E / LIN response timeout | CRC, counter, Data-ID, 150 ms | Hold last safe theme or off | `0x22 0xF19E` last valid theme |
| `B2219-02` | RGB LED channel open or short | Per-channel current window | Isolate channel via eFuse | `0x31 0x0401`, `0x22 0xF19F` |
| `B2219-03` | RGB driver over-temperature | NTC + thermal model | Derate then off at 110 degC | `0x22 0xF19F` |
| `B2219-04` | eFuse I2t trip or channel overcurrent | eFuse analog current sense | Latch-off channel only | `0x22 0xF191` supply snapshot |
| `B2219-05` | LIN checksum or Response_Error | Enhanced checksum and counter | Discard frame, retry, isolate node | `0x19 0x0A` |
| `B2219-06` | Welcome or drive-mode theme contradiction | Priority arbiter and timeout | Hold neutral theme | `0x22 0xF19E` |
| `B2219-07` | Gamma map or fade calibration CRC invalid | NVM CRC at boot and runtime | Factory default linear table or off | `0x27`/`0x29` gated `0x2E` |
| `B2219-08` | Supply undervoltage / crank shed / watchdog | Voltage monitor + WdgM | Ambient off, exterior lighting unaffected | `0x22 0xF191` |
| `B2219-09` | Coding or RXSWIN CRC invalid | NVM CRC at boot and runtime | Default-to-off coding | `0x27`/`0x29` gated `0x2E` |
| `U0140` | Lost communication with zone / HMI master | Heartbeat timeout 300 ms *(illustrative)* | Hold last theme then off | `0x19 0x0A` |

UDS services: `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x27` SecurityAccess, `0x29` Authentication, `0x2E`, `0x31`, `0x19`, `0x14` *[Ref 7]*. P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*. Gateway routing over DoIP and UDSonLIN `0x3C`/`0x3D` with classic checksum on diagnostic frames and N_As 1000 ms *[Ref 15]*.

---

## Reality Cross-Check

- **Logical function and persistent LIN nodes (G-02).** Catalogue `WEB-B` lists `ECU-BD-AMB` as `ZCU-FL`, `S32K3`, `LIN`, `QM`. Production ambient lighting uses LIN colour-mixing responder nodes driving RGB light guides; public reference designs document 16,383 colours and 1,023 intensity levels *[Ref 13]*. The function is therefore a `ZCU-FL` logical controller supervising persistent LIN RGB nodes, not a separate metal ECU.
- **QM with FFI, not a safety goal (G-03).** Catalogue `QM` is retained; no ISO 26262 safety goal is claimed. The controlling safety obligation is the `ZCU-FL` integration boundary: time/space partitioning and independent eFuse groups prevent the ambient function from violating ASIL B exterior-lighting or restraint partitions, with DFA over shared KL30, clock and LIN resources *[Ref 6, Ref 12]*. ISO 21448:2022 SOTIF is not applicable to low-luminance interior accent lighting.
- **µA parked current supersedes mA targets (G-01).** Sourced <100 µA per 12 V ECU target supersedes earlier <5 mA `ZCU-FL` illustrative budgets; RGB driver standby <10 µA, verified with LV 124 E-19 after 2 h soak *[Ref 10]*.
- **LIN/UDSonLIN diagnostics (G-10).** LIN 2.2A / ISO 17987 enhanced checksum applies to application frames, while `0x3C`/`0x3D` diagnostic frames always use classic checksum; UDSonLIN N_As is 1000 ms and the LIN commander acts as diagnostic gateway *[Ref 2, Ref 3, Ref 15]*. `0x27` SecurityAccess and `0x29` Authentication are distinct per ISO 14229-1:2026; UN R156 01 series (in force 2026-06-04) requires per-approval RXSWIN protection and verified rollback *[Ref 7, Ref 14]*.
- **Contradictions and open calibration ledger.** (1) Theme and drive-mode orchestration reside at G3 on `HPC-CENTRAL`, so lost commands must not cause abrupt flashes. (2) Crash-off override policy is OEM-specific and must be coordinated with `ECU-BD-BCM` and `ECU-IF-ICU`. (3) Calibration ledger: FFI timing/power budget with ASIL B `ZCU-FL` partitions; maximum cabin luminance policy; gamma tables and fade slopes; thermal derate/cut curves; eFuse I2t vs wire gauge; LIN schedule, NAD and diagnostic route map; parked-current allocation; production DTC/DID/RID numbers; per-approval RXSWIN register.

---

## References

1. EUR-Lex. [Regulation (EU) 2026/2595 — UN Regulation No. 48, installation of lighting and light-signalling devices (exterior lighting boundary context)](https://eur-lex.europa.eu/eli/reg/2026/2595) (accessed 2026-12-26).
2. LIN-CiA. [LIN Specification Package 2.2A](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [LIN standards overview](https://lin-cia.org/standards) (accessed 2026-12-26).
3. ISO. [ISO 17987-3:2025 — Road vehicles, Local Interconnect Network (LIN), Part 3: Protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [AUTOSAR_CP_SWS_E2ELibrary R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) (accessed 2026-12-26).
5. ISO. [ISO 26262-6:2018 — Road vehicles, functional safety, product development at the software level](https://www.iso.org/standard/68388.html) (accessed 2026-12-26).
6. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses, Clause 5.4.9 / Table 1 and dependent failure analysis](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) (accessed 2026-12-26).
7. ISO. [ISO 14229-1:2026 — Unified diagnostic services (UDS) application layer](https://www.iso.org/standard/87962.html) (accessed 2026-12-26).
8. AUTOSAR. [AUTOSAR_CP_SWS_RTE R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_RTE.pdf) and [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
9. ISO. [ISO 16750-2:2023 — Road vehicles, environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
10. Low-Iq automotive electronics design references: [low quiescent-current design note SSZT115](https://www.ti.com/lit/ta/sszt115/sszt115.pdf), [SLVAFN1 low-Iq sleep reference](https://www.ti.com/document-viewer/lit/html/SLVAFN1/GUID-5E54AC1F-2A51-466F-A622-F98558154571), [NHTSA TSB 2016076/13 whole-vehicle sleep reference](https://static.nhtsa.gov/odi/tsbs/2026/MC-11027254-0001.pdf) (accessed 2026-12-26).
11. Automotive smart high-side switch public product documentation: [automotive eFuse with adjustable current trip and I2t wire protection](https://www.infineon.com/products/power/efuses/automotive/profet-wire-guard-12v-automotive) (accessed 2026-12-26).
12. ISO. [ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF)](https://www.iso.org/standard/69706.html) (accessed 2026-12-26).
13. Public ambient RGB lighting reference documentation: [advanced communication solutions for lighting, CAN and LIN protocols, 16,383 colours and 1,023 intensity levels](https://developerhelp.microchip.com/xwiki/bin/view/applications/power/leds/advanced-communication-solutions-for-lighting-/can-lin-protocols) (accessed 2026-12-26).
14. ISO/SAE. [ISO/SAE 21434:2021 — cybersecurity engineering](https://www.iso.org/standard/70918.html), EUR-Lex. [UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) and UNECE. [ECE/TRANS/WP.29/2025/142 — UN R156 01 series](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) (accessed 2026-12-26).
15. ISO. [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7 sample text](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [UDSonLIN timing reference (N_As 1000 ms)](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) · [sibling ECU-BD-IL](./ecu-bd-il.md).

