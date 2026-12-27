# ECU-BD-AGS ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-ags.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-ags.md).

# ECU-BD-AGS — Active Grille Shutter / Active Aerodynamics Controller: Per-ECU V-Model Deep Dossier

**Canonical ID:** `ECU-BD-AGS` · **Canonical name:** Active Grille Shutter / Active Aerodynamics Controller · **Domain:** D4 Body, Comfort & Lighting (`ECU-BD-*`) · **Wave B discovery priority:** `P2` (`Production`, `D4`)
**Baseline / provenance:** `DERIVED` from [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 19, §2.1 P2 list and §6 calibration item 19; anchored to [COVERAGE_MANIFEST.md](./COVERAGE_MANIFEST.md), [ecu-master-catalogue.md](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) D4 rows and D4 gap `G-02` (persistent smart edge actuator nodes alongside ZCUs)
**Parent derivation:** [04-body-comfort-lighting.md](../domains/04-body-comfort-lighting.md) · **Reality ledger:** [04-body-comfort-lighting.md](../web-evidence/04-body-comfort-lighting.md) · **Host fabric anchor:** [sdv-architecture-overview.md](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md)
**Governing documents:** [SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [ADR-005-mermaid-and-sysml-v2-diagram-standard.md](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md)
**Date / evidence access:** 2026-12-26 · **V-Model gate status:** `**Status**: Approved` for `DOM`..`SWE.4` chains subject to OEM HARA/TARA, pedestrian-protection and CO2/emissions authority plus actuator calibration sign-off *(assumption)*

**Conformance intent.** This dossier closes the Wave B `P2` discovery gap for active grille shutter and active aerodynamics actuation: none of the 29 canonical `ECU-BD-*` IDs or D1 IDs owns grille shutter, air-flap or aerodynamic drag actuation with its own LIN/CAN edge node and fail-open default [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 19. It derives the logical ECU function into use cases, all 8 mandatory requirement types, an ASPICE V-Model chain with paired `ATP`/`STP`/`ITP`/`UTP` artefacts, four AUTOSAR Classic software components with module/coding contracts, DTC/UDS behaviour including the `0x27` SecurityAccess vs `0x29` Authentication distinction, a pedestrian-protection and emissions-boundary reality cross-check, and primary-source references accessed 2026-12-26. All cycle times, currents, torques, travel times, thresholds, DTC hex codes and DID/RID numbers are *(illustrative)* or *(assumption)* unless explicitly tied to a numbered reference in `## References`. Local-only tooling (`specify`, `spec-kit-v-model`, `.opencode/`, `.specify/`, `Task.md`, agent playbook) is referenced only as plain code, never as a link.

---

## 1. ECU Working Concept, Placement Gates and Envelope

`ECU-BD-AGS` is the **front active grille shutter and active aerodynamic flap controller**. It arbitrates cooling-air demand from the powertrain thermal system against vehicle-speed aerodynamic drag benefit, drives a spring-return fail-open shutter actuator over a local LIN responder sub-bus, monitors position, motor current and obstruction, and enforces a **hardware fail-open default** (shutter OPEN) on loss of supply, loss of LIN communication, stall, obstruction, overtemperature or crash/pedestrian-protection intervention. The logical controller resides in the `ZCU-FL` QM partition; the shutter and front lower air-flap actuators are **persistent smart LIN edge nodes** in the front fascia, matching D4 gap `G-02` [Ref 16]. Where a CAN FD actuator edge node is selected for high-current multi-flap hardware, the same logical function and fail-open contract apply *(assumption: variant-dependent packaging)*.

**Functional boundary.** `ECU-BD-AGS` commands grille shutter slat angle and optional front lower / underbody aero flaps only. It **never** commands ride height, braking, steering, propulsion torque, hood/pyro deployment or OBD MIL/IUPR state. Ride-height drag/stance control stays with `ECU-CH-ASUS` / `ECU-CH-ARS` *(assumption: chassis domain ownership)*; active-hood pyrotechnics and pedestrian impact confidence stay with `ECU-CH-PED-PROT` / `ECU-CH-CRASH`; authoritative OBD, IUPR and OBM status stay with the homologated `ECU-PT-ECM` / `ECU-PT-PCM` under UN R154 [2026/1130] and UN R83 [Ref 1, Ref 2, Ref 3].

**Why a separate canonical ID is required.** [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 19 records that D4 `G-02` confirms persistent smart edge ECUs alongside ZCUs, yet no existing D4 or D1 ID owns active grille shutter, air-flap or ride-height aerodynamic drag actuation with its own LIN/CAN edge node and fail-open default. UN R154 / R83 set the CO2, fuel-consumption and emissions test basis that motivates shutter closure, while pedestrian-protection interaction imposes hard fail-open and non-interference boundaries that cannot be absorbed by a lighting, wiper or cooling-fan SWC *(assumption: domain arbitration)*.

| Property | Value | Basis |
|---|---|---|
| Catalogue row | Wave B discovered `ECU-BD-AGS`, Active Grille Shutter / Active Aerodynamics Controller, `P2`, `Production`, `D4`; **not** among the 153 entries of the master catalogue | [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 19, §2.1 |
| Host / SoC class | Logical policy in `ZCU-FL` `S32K3`-class MCU *(illustrative selection per D4 catalogue)* plus persistent LIN smart shutter actuator node(s) with H-bridge, Hall/potentiometer position sensing and current sense; optional CAN FD multi-flap edge node *(assumption)* | D4 `G-02` [Ref 16]; catalogue `S32K3` class *(illustrative)* |
| Stack | AUTOSAR Classic Platform R24-11 (R26-11 target baseline): RTE/VFB, Com/PduR/CanIf/LinIf, CAN FD E2E Profile 2 / Profile 5 + SecOC on safety-adjacent crash/pedestrian PDUs, LIN 2.2A / ISO 17987-3 commander with enhanced checksum + payload counter, Dem/FiM/Dcm/NvM/WdgM, UDS on DoIP/DoCAN and UDSonLIN `0x3C`/`0x3D` [Ref 4, Ref 5, Ref 6, Ref 7, Ref 13] | Standard-based |
| Safety target | **QM** logical function *(assumption pending OEM HARA)*; ASIL-B *(illustrative)* QM-to-ASIL FFI interface toward `ZCU-FL` pedestrian/crash partitions; hardware spring-return fail-open is an independent mechanical safe state; ISO 26262-9:2018 Clause 5.4.9 / Table 1 dependent-failure and SEooC-FFI caveats apply [Ref 8, Ref 9] | *(assumption)*; [Ref 8, Ref 9] |
| SOTIF applicability | ISO 21448:2022 applies *(assumption)* to cooling-demand arbitration and obstruction sensing without E/E fault (icing, snow, leaves, debris, towing, high ambient, front-fascia damage) [Ref 10] | *(assumption)*; [Ref 10] |
| Security target | SEC P0 *(assumption)* under ISO/SAE 21434 and UN R155 [2025/5]; UN R156 01 series (in force 2026-06-04) for signed shutter calibration and per-approval RXSWIN [Ref 11, Ref 12] | *(assumption)*; [Ref 11, Ref 12] |
| Power envelope | 12 V nominal, ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start, -14 V / 60 s reverse polarity [Ref 14]; shutter actuator peak 8–15 A during obstruction stall *(illustrative)*, 12 W average active duty *(illustrative)*; parked quiescent target <100 µA per 12 V ECU *(sourced target)* with actuator node standby <20 µA *(assumption)* [Ref 15] | [Ref 14, Ref 15], rest *(illustrative)* / *(assumption)* |
| Thermal / mechanical envelope | Front-fascia actuator -40 to +85 degC ambient *(illustrative)*; driver junction derate from 95 degC and cut-off at 110 degC *(illustrative)*; spring-return travel to full OPEN within 300 ms on power loss *(assumption)*; obstruction reversal within 200 ms of current-signature threshold crossing *(illustrative)* | *(illustrative)* / *(assumption)* |
| Timing envelope | CAN FD policy cycle 100 ms, LIN 19.2 kbit/s *(illustrative, normative 1–20 kbit/s [Ref 4, Ref 5])* with 50 ms actuator command slot and 150 ms responder frame timeout *(illustrative)*; crash/pedestrian open command over CAN FD E2E + discrete hardwired enable within 100 ms *(assumption)*; E2E command timeout 300 ms → fail-open | [Ref 4, Ref 5], rest *(illustrative)* / *(assumption)* |

### 1.1 Placement gate decision G1–G5

| Gate | Canonical decision rule | Application to `ECU-BD-AGS` |
|---|---|---|
| **G1** | ASIL-D / FTTI under 20 ms / direct fail-safe actuator loop → `EDGE-LOCAL` or `SAFETY-ISLAND` | **Interface-triggered, not function-triggered.** Shutter motion itself is QM and slow; the crash/pedestrian veto is sourced from the `ZCU-FL` ASIL-B/D safety island and a discrete hardwired de-energise path to the actuator eFuse *(assumption)*, so FFI evidence at the shared zone boundary is mandatory [Ref 8, Ref 9]. |
| **G2** | Regional I/O, power distribution, local actuation, high channel count → `ZCU-<POS>` | **Governing gate (co-primary with G5).** `ZCU-FL` owns policy arbitration, local eFuse group, LIN commander, position feedback and diagnostic routing. |
| **G3** | Fusion, optimisation, graphics, OTA orchestration → `HPC-*` | **Client only.** `HPC-CENTRAL` / `ECU-PT-ECM` supply drive-mode, thermal-demand and signed OTA campaign context; signed calibration packages are distributed via `ECU-SY-UCM` and `ZCU-FL`, never executed autonomously in the actuator node *(assumption)*. |
| **G4** | Redundancy, portability, failover → `SHARED` | **Limited.** No actuator redundancy is claimed; safe state is mechanical spring-return OPEN. Grill-blockage and thermal-derate diagnostics are mirrored to `ECU-PT-ECM`/`PCM` as raw evidence only, never as MIL/IUPR authority (D1 `G-03`). |
| **G5** | Certified supplier black box / persistent smart edge actuator → retain `EDGE-LOCAL` | **Governing gate (co-primary with G2).** Front-fascia shutter module is a sealed, supplier-calibrated LIN responder with documented HSI, torque/pinch curve and independent fail-open spring [Ref 16]; its NAD, LDF slot and calibration CRC are variant-generated and diagnosable. |

**Gate path:** `G2` + `G5` primary; `G1` interface-only FFI; `G3` command/OTA producer; `G4` raw-evidence mirroring only. Matches D4 `G-02` in [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 19 and [04-body-comfort-lighting.md](../domains/04-body-comfort-lighting.md) §2.

### 1.2 Variant applicability

| Variant | Applicability of `ECU-BD-AGS` | Configuration delta *(assumption)* |
|---|---|---|
| `VAR-CEV-001` | Battery-electric: shutter primarily for battery/radiator thermal management and high-speed drag reduction; low engine-warm-up demand | 1 LIN shutter NAD + 1 front lower aero-flap NAD; higher cooling-demand priority; cabin heat-pump coordination via `ECU-EN-TSUP`; winter icing obstruction profile enabled |
| `VAR-PSUV-001` | ICE / mild-hybrid SUV: faster catalyst warm-up and elevated frontal area make closure benefit larger; higher debris/obstruction exposure | 2 LIN shutter/flap NADs or 1 CAN FD multi-flap edge node; warm-up closure permitted below 60 km/h *(illustrative)*; tow/temperature derate map active |
| `VAR-CVAN-001` | Commercial van: grille-open cooling margin prioritised, reduced closure duty, fleet serviceability emphasis | Shutter present but aero-flap optional; conservative thermal margins; 24 V option eFuse trip curve *(assumption)*; service `0x31` travel learn mandatory at EOL |

Authenticated NVM coding selects the variant and actuator topology with CRC and monotonic version; invalid CRC de-energises the shutter drive and reports `B2280-07` *(illustrative)* with the spring forcing OPEN.

---

## 2. Use-Case Catalogue (`UC-AGS-*`)

Budgets, speeds, currents and thresholds are *(illustrative)* / *(assumption)* unless a reference is given. Trace anchors use canonical D4 / D1 / D2 IDs.

| ID | Use case | Trigger / preconditions | Lead actors | ASIL *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-AGS-01` | High-speed aerodynamic closure with cooling-margin guard | Vehicle speed above 60 km/h *(illustrative)*, coolant/oil/charge-air temperatures below calibrated ceilings, no obstruction, hood closed | `ECU-PT-ECM`, `ZCU-FL`, `ECU-BD-AGS`, LIN shutter node | QM with ASIL-B FFI interface | Shutter ramps to commanded closure angle with position feedback confirmed; linear drag reduction improves CO2/range under UN R154 WLTP-relevant conditions [Ref 1, Ref 2]; cooling margin preserved | `REQ-AGS-FN-001`, `REQ-AGS-SF-002` |
| `UC-AGS-02` | Cooling-demand override and thermal derate | Radiator coolant, oil, charge-air or battery temperature approaching limit; towing, hill climb or high ambient | `ECU-PT-ECM` / `ECU-PT-TMS`, `ECU-EN-TSUP`, `ECU-BD-AGS` | QM | Shutter opens before thermal limit; if actuator stalls closed, `B2280-02` stored and powertrain thermal-derate request mirrored to `ECU-PT-ECM` *(assumption)*; fail-open spring path independent of software | `REQ-AGS-FN-002`, `REQ-AGS-SF-003` |
| `UC-AGS-03` | Pedestrian protection and crash fail-open | Active-hood deployment pre-crash confidence from `ECU-CH-CRASH` / `ECU-CH-PED-PROT`, or crash event from `ECU-CH-SRS` | `ECU-CH-CRASH`, `ECU-CH-PED-PROT`, `ZCU-FL`, `ECU-BD-AGS` | QM / ASIL-B FFI interface | E2E + discrete hardwired veto de-energises H-bridge; shutter returns OPEN within 300 ms *(assumption)*; closure inhibited until authenticated service reset; no interference with hood lift or UN R127 frontal geometry [Ref 17] | `REQ-AGS-SF-001`, `REQ-AGS-SF-004` |
| `UC-AGS-04` | Obstruction, icing and pinch detection | Leaf, snow, ice, road debris or foreign object blocks slat travel; current signature or position deviation | `ECU-BD-AGS`, LIN shutter node, `ECU-PT-ECM` | QM / SOTIF *(assumption)* | Current threshold crossing triggers reversal then fail-open retry; repeated stall latches `B2280-02` and disables closure until service; raw evidence mirrored to emissions controller [Ref 10] | `REQ-AGS-FN-003`, `REQ-AGS-PT-002` |
| `UC-AGS-05` | Sleep, crank shed and low-voltage survivability | IG off, parked stand-time, ISO 16750-2 crank dip or supply undervoltage | `ECU-EN-PWR`, `ZCU-FL`, `ECU-BD-AGS` | QM | Actuator command parked at OPEN, LIN go-to-sleep, parked <100 µA per 12 V ECU *(sourced target)* [Ref 15]; no unexpected closure during crank | `REQ-AGS-EN-003`, `REQ-AGS-PT-003` |
| `UC-AGS-06` | Diagnostics, EOL calibration and signed rollback | Authorised tester via DoIP/UDS; EOL actuator learn; signed OTA campaign under UN R156 01 series | `ECU-SY-DCM`, `ECU-SY-UCM`, `ZCU-FL`, LIN NAD | QM / security-critical | `0x27`/`0x29` gated `0x2E` coding and `0x31` travel/pinch/thermal routines; `0x3C`/`0x3D` UDSonLIN to actuator NAD; RXSWIN verified on rollback [Ref 7, Ref 11, Ref 12, Ref 13] | `REQ-AGS-DI-001`..`003`, `REQ-AGS-SE-002` |

---

## 3. Mandatory Requirement Types (8 types, 24 rows)

Every row uses the eight-column contract of [REQUIREMENT_DECOMPOSITION_STANDARD.md](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical D4 / D1 / D2 trace IDs. Unsourced numeric values are *(illustrative)* / *(assumption)*; sourced values cite `[Ref n]`.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AGS-FN-001` | SYS.2 | On a valid `AgsTargetAngle` command the ECU shall drive the shutter and optional aero flaps to the requested position using closed-loop Hall/potentiometer feedback and shall confirm position within 500 ms *(illustrative)*. | Deliver aerodynamic drag reduction without uncommanded motion | QM / P1 | `D4 G-02` [Ref 16], `UC-BD-12` | Actuator bench plus LIN trace and position acquisition | `UC-AGS-01` |
| `REQ-AGS-FN-002` | SWE.1 | The ECU shall grant cooling-demand override from `ECU-PT-ECM` / `ECU-PT-TMS` and battery thermal requests from `ECU-EN-TSUP` with priority over aerodynamic closure, and shall open the shutter before the calibrated coolant ceiling *(illustrative hysteresis)*. | Prevent powertrain or battery thermal derate caused by closure | QM / P0 | `REQ-PT-EN-003`, `REQ-EN-TMS-002` *(assumption: thermal policy links)* | Thermal-chamber HIL plus powertrain co-simulation | `UC-AGS-02` |
| `REQ-AGS-FN-003` | SWE.1 | On obstruction, pinch or stall detection the ECU shall reverse actuator drive once, then command OPEN and latch a closure-inhibit until an authenticated service reset; it shall never exert sustained force against a trapped object. | Protect pedestrians, service personnel and actuator mechanism | QM / P0 | `REQ-BD-PT-002`, `REQ-BD-DI-003`, [Ref 10] | Pinch gauntlet, ice/debris bench and current-signature test | `UC-AGS-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AGS-PT-001` | SYS.2 | CAN FD policy cycle shall be 100 ms *(illustrative)* with 300 ms command E2E timeout; local LIN 2.2A / ISO 17987 sub-bus shall run at 19.2 kbit/s *(illustrative within normative 1–20 kbit/s)* with 50 ms actuator slot, 8-byte frames, enhanced checksum and payload counter, and 150 ms frame timeout *(illustrative)* [Ref 4, Ref 5]. | Deterministic bounded actuator control | QM / P1 | `REQ-BD-PT-003`, `REQ-BD-IF-003`, [Ref 4, Ref 5] | Bus schedule timing plus checksum/counter fault injection | `UC-AGS-01`, `UC-AGS-04` |
| `REQ-AGS-PT-002` | SWE.2 | Obstruction current-signature classification shall run on a 10 ms *(illustrative)* local actuator task and initiate reversal within 200 ms *(illustrative)* of threshold crossing; full-range mechanical travel shall complete within 1.0 s *(illustrative)* and spring-return OPEN within 300 ms on power loss *(assumption)*. | Bound pinch exposure and thermal response latency | QM / P0 | `REQ-BD-PT-004`, `UC-BD-02` | High-speed current capture plus mechanical travel rig | `UC-AGS-04` |
| `REQ-AGS-PT-003` | SWE.3 | Parked quiescent current of the `ECU-BD-AGS` path shall target <100 µA per 12 V ECU *(sourced target)* with LIN responder standby <20 µA *(assumption)*, verified after 2 h soak; wake on LIN 250 µs–5 ms pulse and CAN FD wake frame *(standard LIN wake range)* [Ref 4, Ref 15]. | Prevent fleet stand-time battery drain | QM / P0 | `REQ-BD-PT-004`, [Ref 4, Ref 15] | Sleep-current bench and wake-pulse test | `UC-AGS-05` |

### 3.3 Safety requirements (ISO 26262 — QM with FFI and pedestrian/crash interface)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AGS-SF-001` | SYS.1 | No ISO 26262 safety goal is allocated to the QM shutter policy *(assumption pending OEM HARA)*; the `ZCU-FL` integration safety concept shall bound this function's CPU, power and bus influence so it cannot violate ASIL-B/D pedestrian-impact, active-hood or crash partitions [Ref 8, Ref 9]. | FFI and dependent-failure control at shared zone boundary | QM / ASIL-B-D FFI interface / P0 | `REQ-BD-SF-003`, `REQ-CH-PEDP-SAF-002` *(assumption: D2 link)*, [Ref 8, Ref 9] | FFI/DFA analysis, MPU/WCET partition test and eFuse isolation test | `UC-AGS-03` |
| `REQ-AGS-SF-002` | SYS.2 | TSR (interface-level): any shutter H-bridge short, overcurrent, LIN timeout, position-sensor implausibility or watchdog expiry shall de-energise the actuator drive and allow the mechanical spring to force OPEN, without disturbing ASIL-B/D `ZCU-FL` power rails or crash communication. | Independent passive safe state for a safety-adjacent body actuator | QM / ASIL-B FFI interface / P0 | `REQ-BD-SF-004`, `REQ-BD-EN-003`, [Ref 9] | Short-circuit, bus-dominant and supply fault injection | `UC-AGS-02`, `UC-AGS-04` |
| `REQ-AGS-SF-003` | SWE.1 | SSR: on powertrain thermal-limit request or confirmed stall-closed condition the ECU shall command OPEN and shall mirror a raw thermal-derate evidence flag to `ECU-PT-ECM`, which alone decides any powertrain derate or OBD/MIL action. | Preserve homologated emissions and thermal authority split (D1 `G-03`) | QM / P0 | `REQ-PT-DIA-004`, [Ref 1, Ref 2, Ref 3] | HIL fault injection plus authority-boundary audit | `UC-AGS-02` |
| `REQ-AGS-SF-004` | SWE.2 | On a validated pedestrian-impact confidence or crash signal from `ECU-CH-CRASH` / `ECU-CH-PED-PROT`, the ECU shall inhibit all closure, de-energise the H-bridge via E2E/SecOC CAN FD command and the discrete hardwired enable line, and shall remain locked OPEN until an authenticated service reset. | Never worsen frontal pedestrian kinematics or trap a limb during active-hood lift | QM / ASIL-B FFI interface / P0 | `REQ-CH-PEDP-DIA-003` *(assumption: D2 link)*, [Ref 17] | Crash-signal HIL plus hardwired-veto fault injection | `UC-AGS-03` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AGS-SE-001` | SYS.2 | `AgsTargetAngle`, `CoolingOverrideReq` and `AgsCrashOpen` PDUs shall carry AUTOSAR E2E CRC, counter and Data-ID; crash/pedestrian PDUs shall additionally carry SecOC MAC and freshness bit; malformed or replayed frames shall be ignored and the actuator held OPEN [Ref 6]. | Prevent spoofed closure and bus flood; bound replay | Security-critical / P0 | `REQ-BD-SE-002`, `REQ-BODY-SYS-021`, [Ref 6] | CRC/counter/MAC injection and replay HIL | `UC-AGS-01`, `UC-AGS-03` |
| `REQ-AGS-SE-002` | SWE.1 | `0x2E` writes to shutter calibration, thermal derate maps, coding and NAD, plus `0x31` actuator routines, shall require `0x29` Authentication (preferred for PKI-equipped workshops) or `0x27` SecurityAccess (legacy seed-and-key) first; these are distinct ISO 14229-1:2026 services and are not interchangeable [Ref 7]. | Align UDS access control with UN R156 SUMS | Security-critical / P1 | `REQ-BD-SE-003`, `REQ-BODY-SYS-028`, [Ref 7, Ref 11, Ref 12] | Negative-response, seed/key and certificate test | `UC-AGS-06` |
| `REQ-AGS-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation and LIN NAD spoofing; OTA rollback shall verify per-approval RXSWIN under UN R156 01 series and preserve authenticated crash-lock and calibration state [Ref 11, Ref 12]. | Bound diagnostic and update attack surface | Security-critical / P1 | `REQ-BD-SE-004`, [Ref 11, Ref 12] | Fuzz test on DoIP/LIN NAD plus signed rollback trial | `UC-AGS-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AGS-DI-001` | SYS.2 | The ECU shall support UDS `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31`, `0x3E`, `0x85` over DoIP / DoCAN gateway with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*, and UDSonLIN segmented `0x3C`/`0x3D` to the actuator NAD with N_As 1000 ms *(standard)* [Ref 7, Ref 13]. | Common EOL and service diagnostic baseline | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002`, [Ref 7, Ref 13] | UDS conformance and UDSonLIN multi-frame test | `UC-AGS-06` |
| `REQ-AGS-DI-002` | SWE.1 | On stall, obstruction, open/short motor, overcurrent, overtemperature, position-sensor implausibility, spring-return self-test failure, LIN timeout or crash-veto line fault the ECU shall store a DTC with snapshot of battery voltage, actuator temperature, motor current peak, commanded vs measured angle and vehicle speed *(illustrative snapshot)*. | Field root-cause analysis for intermittent aero faults | QM / P1 | `REQ-BD-DI-003`, [Ref 7] | Fault injection plus DTC snapshot check | `UC-AGS-04` |
| `REQ-AGS-DI-003` | SWE.3 | `0x31` RoutineControl shall cover spring fail-open travel verification, pinch current-signature learn, end-stop position learn and derate-curve CRC check, storing pass/fail plus CRC in NVM; actuator routines shall be interlocked to standstill <5 km/h *(illustrative)*, hood closed and no crash/pedestrian event active. | Traceable EOL calibration with road-safety interlock | QM / P1 | `REQ-BD-DI-004`, [Ref 7, Ref 17] | EOL HIL plus speed-inhibit and crash-inhibit test | `UC-AGS-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AGS-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` *(assumption)* and set shutter/flap count, allowed closure envelope and thermal priority; invalid CRC shall disable closure and force OPEN with `B2280-07` *(illustrative)*. | One binary family across variants with safe default | QM / P1 | `REQ-BD-CF-001`, `REQ-BODY-SYS-028` | Variant matrix HIL plus NVM CRC corruption | `UC-AGS-06` |
| `REQ-AGS-CF-002` | SWE.2 | Market coding shall select UN R154 / UN R83 CO2-relevant closure schedules, winter-icing obstruction profile and 12 V or 24 V eFuse trip curves without source-code forks; LIN NADs and LDF schedules shall be variant-generated. | Policy by data, not forks | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-003` | Market-variant bench plus LDF static check | `UC-AGS-01`, `UC-AGS-04` |
| `REQ-AGS-CF-003` | SWE.3 | Thermal derate curve, obstruction current threshold, travel limits and calibration maps shall be CRC-protected calibration sets with independent default-to-OPEN values on invalid NVM. | Deterministic fail-open under corrupt calibration | QM / P1 | `REQ-BD-CF-004`, [Ref 1, Ref 7] | Calibration-corruption fault injection | `UC-AGS-02`, `UC-AGS-04` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AGS-IF-001` | SYS.2 | `CoolingOverrideReq`, `AgsTargetAngle`, `VehicleSpeed`, `AmbientTemp`, `HoodClosedState` and `DriveModeState` shall arrive over CAN FD / SOME-IP gateway via `ZCU-FL` with E2E Profile 2 CRC, counter and Data-ID *(illustrative Profile 2 selection)*; `AgsCrashOpen` and `PedImpactConf` shall use E2E Profile 5 + SecOC MAC/freshness *(assumption)*. | Protected deterministic command transport with crash-path integrity | QM / ASIL-B FFI interface / P0 | `REQ-BD-IF-001`, [Ref 6] | Bus trace plus E2E/SecOC fault injection | `UC-AGS-01`, `UC-AGS-03` |
| `REQ-AGS-IF-002` | SWE.2 | Local LIN 2.2A / ISO 17987 channel to shutter and aero-flap responders shall use 19.2 kbit/s *(illustrative)*, 8-byte frames with enhanced checksum plus payload counter, unique NADs and UDSonLIN `0x3C`/`0x3D` (classic checksum on diagnostic frames) [Ref 4, Ref 5, Ref 13]. | Low-cost deterministic smart-actuator bus | QM / P1 | `REQ-BD-IF-003`, [Ref 4, Ref 5, Ref 13] | LIN schedule timing, NAD and checksum injection | `UC-AGS-01`, `UC-AGS-06` |
| `REQ-AGS-IF-003` | SWE.1 | The ECU shall publish `AgsPosition`, `AgsStatus`, `AgsFaultBitmap`, `AgsThermalEvidence` and `AgsShedAck` over E2E CAN FD / SOME-IP gateway with a 200 ms *(illustrative)* heartbeat; it shall not publish ASIL-B/D hood, restraint, braking, ride-height, MIL or IUPR signals. | Closed-loop status with strict interface boundary | QM / P1 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Gateway SiL heartbeat and interface audit | `UC-AGS-02`, `UC-AGS-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-AGS-EN-001` | HWE | Zone and front-fascia actuator electronics shall survive ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min, 26 V / 60 s jump start and -14 V / 60 s reverse polarity; UN R10 07-series EMC and ISO 11452 / CISPR 25 qualification apply to the front sensor and actuator harness [Ref 14, Ref 18]. | 12 V electrical and front-radiator EMC stress survival | QM / P0 | `REQ-BD-EN-001`, `REQ-BD-EN-002`, [Ref 14, Ref 18] | ISO 16750-2 bench plus EMC chamber | `UC-AGS-04`, `UC-AGS-05` |
| `REQ-AGS-EN-002` | HWE | Actuator H-bridge shall current-limit and derate on junction rise, cut off at 110 degC *(illustrative)* and be protected by an independent eFuse with I2t wire protection and analog current sense; mechanical spring shall return the shutter OPEN with supply and LIN disconnected. | Prevent harness overheating and guarantee passive safe state | QM / ASIL-B FFI interface / P0 | `REQ-BD-EN-003`, [Ref 16, Ref 19] | Thermal chamber, short-circuit bench and power-loss travel test | `UC-AGS-02`, `UC-AGS-03`, `UC-AGS-04` |
| `REQ-AGS-EN-003` | SYS.2 | During cold-crank dip the zone shall shed aero closure before exterior lighting and crash partitions; parked state shall meet <100 µA per 12 V ECU *(sourced target)* with actuator standby <20 µA *(assumption)* and LIN go-to-sleep [Ref 4, Ref 15]; road-spray, stone-chip, salt and ice exposure shall be qualified for front-fascia mounting *(assumption)*. | Preserve start capability, stand-time battery and front-end durability | QM / P0 | `REQ-BD-EN-004`, `REQ-BD-PT-004`, [Ref 15] | Crank-profile HIL, sleep measurement and environmental durability rig | `UC-AGS-05` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Development chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | ID | Work product / design statement | Paired test artifact | Verification focus | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-AGS-001` | Front active grille shutter and active aero flap intent: drag/CO2 benefit vs cooling margin, fail-open default and pedestrian-protection non-interference across variants | `ATP-AGS-001` (Acceptance Test Plan) | WLTP/CO2-relevant drag correlation, cooling acceptance, pedestrian non-interference, variant coverage | `D4 G-02`, [Ref 1, Ref 17] | **Status**: Approved |
| `SYS.1` | `SYS1-AGS-001` | QM classification, FFI envelope toward `ZCU-FL` ASIL-B/D pedestrian and crash partitions, passive fail-open safety claim *(assumption pending OEM HARA)* | `ATP-AGS-002` (Integration Acceptance Plan) | FFI/DFA evidence, crash-open behaviour, independent power isolation | `REQ-AGS-SF-001`, [Ref 8, Ref 9] | **Status**: Approved |
| `HAZ` | `HAZ-AGS-001` | Hazard, trigger-condition and dependent-failure analysis: unintended closure blocking cooling or trapping a limb; SOTIF icing/debris/towing insufficiencies without E/E fault; FFI to active-hood deploy [Ref 8, Ref 10] | `ATP-AGS-003` (Hazard / SOTIF Scenario Acceptance Plan) | Scenario-based SOTIF validation, DFA over shared KL30/LIN, crash-veto coverage | `REQ-AGS-SF-001`..`004`, [Ref 8, Ref 9, Ref 10] | **Status**: Approved |
| `SYS.2` | `SYS2-AGS-001` | Allocation to `ZCU-FL`, LIN/CAN FD smart actuator node, eFuse group, discrete crash veto and QM/ASIL partition boundary | `STP-AGS-001` (System Integration Test Plan) | Bus fault injection, fail-open travel, thermal override, timing budget | `REQ-AGS-SF-002`, `REQ-AGS-PT-001` | **Status**: Approved |
| `HWE` | `SYS2-AGS-H01` / `HWE-AGS-001` | H-bridge, Hall/potentiometer position sensing, current sense, eFuse, LIN transceiver, return spring, front-fascia sealing | `STP-AGS-002` (Hardware Integration Test Plan) | ISO 16750-2, UN R10 EMC, stall current, thermal cut-off, spring travel | `REQ-AGS-EN-001`, `REQ-AGS-EN-002` | **Status**: Approved |
| `SWE.1` | `SWE1-AGS-001` | Software requirements and QM FFI constraints: cooling priority, obstruction reversal, crash lock-open, no MIL/IUPR publication | `ITP-AGS-001` (SW Requirements Verification / Integration Plan) | Requirements review, E2E/SecOC gating, authority-boundary audit | `REQ-AGS-FN-002`, `REQ-AGS-SF-003`, `REQ-AGS-SF-004` | **Status**: Approved |
| `SWE.2` | `SWE2-AGS-001` | AUTOSAR CP SWC partition, RTE/VFB ports, OS tasks, LIN schedule, UDSonLIN gateway | `ITP-AGS-002` (Software Integration Test Plan) | Timing partition test, RTE integration, bus trace, NAD routing | `REQ-AGS-IF-001`..`003` | **Status**: Approved |
| `SWE.3` | `SWE3-AGS-001` | Module detailed design: runnables, arbitration state machine, current-signature detector, calibration CRC and diagnostic routines | `UTP-AGS-001` (Unit Test Plan) | Branch/MC/DC coverage, fault injection, boundary values | `REQ-AGS-PT-002`, `REQ-AGS-DI-002`..`003` | **Status**: Approved |
| `SWE.4` | `SWE4-AGS-001` | MISRA C:2025 / CERT C constructs: static allocation, bounded loops, dual-inverted enable and E2E guard before H-bridge enable | `UTP-AGS-002` (Unit Verification Report) | Static analysis, compiler checks, unit fault injection | `REQ-AGS-SF-002`, `REQ-AGS-SE-001` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

Plain-code tool references only: `specify`, `spec-kit-v-model` v0.7.2, `REQ`/`ATP`/`SYS`/`STP`/`HAZ`/`ARCH`/`ITP`/`MOD`/`UTP`, `Implements`-directive guard.

| Artifact ID | Content | Gate / bidirectional link | Verification | Status |
|---|---|---|---|---|
| `HAZ-AGS-001` | QM classification rationale, FFI/DFA with ASIL-B/D `ZCU-FL` partitions and ISO 21448:2022 SOTIF trigger catalogue *(assumption)* | Feeds `SYS1-AGS-001` FFI envelope and `SYS2-AGS-001` interface constraints | FFI/DFA review with zone safety architect | **Status**: Approved |
| `SYS-AGS-001` | System requirements and integration constraints for `ECU-BD-AGS` | Traces `DOM-AGS-001` → `HWE-AGS-001` / `SWE1-AGS-001`; `**Implements**: DOM-AGS-001, HAZ-AGS-001` | System review plus `STP-AGS-001` | **Status**: Approved |
| `ARCH-AGS-001` | AUTOSAR CP SWC architecture and HSI | Realises `SWE2-AGS-001`; `**Implements**: REQ-AGS-IF-001, REQ-AGS-IF-002, REQ-AGS-SF-004` | `ITP-AGS-002` | **Status**: Approved |
| `MOD-AGS-001`..`004` | Module design per SWC in Section 6 | Realises `SWE3-AGS-001`; `**Implements**: REQ-AGS-FN-001..003, REQ-AGS-DI-001..003, REQ-AGS-SE-002` | `UTP-AGS-001` | **Status**: Approved |
| `TRACE-AGS-001` | Bidirectional traceability matrix DOM ↔ SYS.1 ↔ HAZ ↔ SYS.2 ↔ HWE ↔ SWE.1..SWE.4 | Covers all 24 requirement rows and all 8 paired test plans | Coverage check at every gate | **Status**: Approved |

### 4.3 Functional / safety / non-functional chain summary

| Chain | Level progression | Verification anchor |
|---|---|---|
| Functional / aero-thermal | `SYS.1` drag vs cooling intent → `SYS.2` `ZCU-FL` + LIN smart actuator → `SWE.1` cooling priority and obstruction reversal → `SWE.3` bounded arbitration state machine → `SWE.4` guarded H-bridge enable | `ATP-AGS-001`, `ITP-AGS-001`, `UTP-AGS-001` |
| FFI / pedestrian / crash | `SYS.1` QM + FFI envelope → `HAZ` DFA and SOTIF triggers → `SYS.2` eFuse + discrete hardwired veto → `SWE.1` lock-open on crash confidence → `SWE.4` dual-inverted enable guard | `ATP-AGS-002`, `ATP-AGS-003`, `HAZ-AGS-001`, `UTP-AGS-002` |
| Non-functional / interface | `SYS.1` µA sleep and crank shed → `SYS.2` CAN FD E2E/SecOC + LIN checksum/counter → `SWE.1` 100/150/300 ms budgets *(illustrative)* → `SWE.3` static buffers → `SWE.4` MISRA checks | `STP-AGS-001`, `ITP-AGS-002` |
| Hardware and domain | `DOM` aero CO2 benefit → `SYS.1` QM FFI policy → `SYS.2` `G2` + `G5` placement → `HWE` spring-return, H-bridge, current/position sense | `STP-AGS-002`, [Ref 1, Ref 14, Ref 16] |

---

## 5. ECU-Level Architecture and Working Views

### Diagram 1 — Block architecture (DOM / SYS.2 / HWE)

Traces `SYS1-AGS-001`, `SYS2-AGS-001`, `HWE-AGS-001` and `REQ-AGS-IF-001`.

```mermaid
flowchart TD
  subgraph G3["G3 producers and regulators"]
    ECM["ECU-PT-ECM and ECU-PT-TMS cooling demand"]
    TSUP["ECU-EN-TSUP battery thermal request"]
    CENT["HPC-CENTRAL drive mode and signed OTA"]
    CRASH["ECU-CH-CRASH and ECU-CH-PED-PROT impact confidence"]
    PWR["ECU-EN-PWR power mode and crank shed"]
  end
  subgraph ZFL["G2 ZCU-FL QM partition and FFI boundary"]
    CANFD["CAN FD gateway E2E Profile 2 and SecOC"]
    RTE["AUTOSAR RTE VFB and OS scheduling"]
    ARB["SWC-BD-AGS-ARBIT aero thermal arbiter"]
    THERM["SWC-BD-AGS-THERM cooling margin and derate"]
    MOT["SWC-BD-AGS-MOTION position and obstruction control"]
    DIAG["SWC-BD-AGS-DIAG faults UDS and sleep"]
    LIN["LIN commander channel and UDSonLIN gateway"]
    EFUSE["Smart eFuse aero group and current sense"]
    HARD["Discrete hardwired crash fail-open enable"]
    ASIL["Isolated ASIL-B and ASIL-D hood crash partitions"]
  end
  subgraph NODE["G5 persistent smart edge actuator node"]
    HBR["H-bridge motor driver and current sense"]
    POS["Hall and potentiometer position feedback"]
    SPRING["Mechanical return spring fail-open to OPEN"]
    SHUT["Front grille shutter and lower aero flap"]
    NTC["Actuator NTC temperature sensor"]
  end
  ECM --> CANFD
  TSUP --> CANFD
  CENT --> CANFD
  CRASH --> CANFD
  PWR --> CANFD
  CANFD --> RTE
  RTE --> ARB
  RTE --> THERM
  RTE --> DIAG
  THERM --> ARB
  ARB --> MOT
  DIAG --> MOT
  MOT --> LIN
  DIAG --> EFUSE
  CRASH -->|"SecOC confidence PDU"| HARD
  HARD --> EFUSE
  EFUSE --> HBR
  LIN --> HBR
  HBR --> SHUT
  SPRING -->|"passive OPEN on power loss"| SHUT
  SHUT --> POS
  NTC --> HBR
  POS --> LIN
  HBR --> LIN
  ASIL -.->|"FFI boundary no shared ports"| RTE
  EFUSE -.->|"independent eFuse group"| ASIL
```

### Diagram 2 — Power and signal path with fail-open hardware topology (HWE / G2 + G5)

Traces `REQ-AGS-SF-002`, `REQ-AGS-SF-004`, `REQ-AGS-EN-002`, `REQ-AGS-EN-003`.

```mermaid
flowchart LR
  KL30["KL30 battery rail"] --> SBC["Low-Iq SBC and LIN wake"]
  SBC --> MCU["ZCU-FL QM aero partition"]
  KL30 --> EFAERO["Aero eFuse with I2t and sense"]
  KL30 --> EFASIL["Separate ASIL crash and hood eFuse"]
  EFAERO --> HBR["Smart shutter LIN responder H-bridge"]
  MCU -->|"LIN 19.2 kbit/s and payload counter"| HBR
  CRASH["ECU-CH-CRASH confidence"] -->|"CAN FD E2E and SecOC"| MCU
  CRASH -->|"Discrete hardwired veto"| EFASIL
  EFASIL -->|"De-energise aero driver only"| HBR
  HBR --> MOTOR["Shutter DC motor"]
  MOTOR --> GEAR["Worm gear and return spring"]
  GEAR --> FLAP["Grille slats and aero flap"]
  FLAP --> POS["Position Hall and end-stop switch"]
  POS --> HBR
  HBR -->|"current NTC and position status"| MCU
  COMP["Hardware overtemperature and stall cut-off"] -->|"local isolate"| HBR
  SPRING["Spring-return OPEN mechanical path"] -->|"no power required"| FLAP
  EFASIL --> SAFE["ASIL hood and crash rails unaffected"]
```

### Diagram 3 — Functional decision flow and fail-open safe branch (FR / ALG)

Realises `REQ-AGS-FN-001`, `REQ-AGS-FN-002`, `REQ-AGS-SF-002`, `REQ-AGS-SF-004`.

```mermaid
flowchart TD
  CMD["Receive speed cooling demand target angle and crash confidence"] --> E2E{"E2E and SecOC valid"}
  E2E -->|"No"| OPEN["Command OPEN and hold closure inhibit"]
  E2E -->|"Yes"| CRASH{"Pedestrian impact or crash veto"}
  CRASH -->|"Yes"| OPEN
  CRASH -->|"No"| COOL{"Cooling demand or thermal ceiling active"}
  COOL -->|"Yes"| OPEN
  COOL -->|"No"| SHED{"Crank shed or IG off or LIN timeout"}
  SHED -->|"Yes"| OPEN
  SHED -->|"No"| CODING{"Variant coding and calibration CRC valid"}
  CODING -->|"No"| OPEN
  CODING -->|"Yes"| POS{"Position sensor plausible"}
  POS -->|"No"| OPEN
  POS -->|"Yes"| DRIVE["Drive bounded closure ramp with current monitor"]
  DRIVE --> OBST{"Obstruction current signature"}
  OBST -->|"Yes"| REV["Single reversal then OPEN and latch closure inhibit"]
  OBST -->|"No"| CONF{"Target angle confirmed within 500 ms"}
  CONF -->|"No"| DIAG["Report Dem stall DTC and OPEN"]
  CONF -->|"Yes"| PUB["Publish AgsPosition and AgsStatus"]
  OPEN --> PUB
  REV --> DIAG
  DIAG --> PUB
```

### Diagram 4 — Interaction sequence: cooling demand, obstruction and diagnostics (SYS.2 / SWE.2)

Realises `REQ-AGS-PT-001`, `REQ-AGS-SF-002`, `REQ-AGS-SE-001`, `REQ-AGS-DI-002`.

```mermaid
sequenceDiagram
  participant ECM as "ECU-PT-ECM cooling demand"
  participant ZCU as "ZCU-FL CAN FD gateway"
  participant ARB as "SWC-BD-AGS-ARBIT"
  participant MOT as "SWC-BD-AGS-MOTION"
  participant NODE as "LIN smart shutter responder"
  participant DIAG as "SWC-BD-AGS-DIAG"
  ECM->>ZCU: "CoolingOverrideReq E2E Profile 2 CRC counter Data-ID"
  ZCU->>ARB: "RTE cooling demand with E2E status"
  ARB->>ARB: "Arbitrate speed drag benefit and thermal margin"
  alt Cooling margin sufficient and no crash veto
    ARB->>MOT: "Bounded closure target angle"
    MOT->>NODE: "LIN position command with enhanced checksum and counter"
    NODE-->>MOT: "Measured angle motor current and NTC"
    MOT-->>ZCU: "AgsPosition and AgsStatus nominal"
  else Obstruction stall or LIN 150 ms timeout
    NODE-->>MOT: "Current spike or missing responder frame"
    MOT->>NODE: "Single reversal then OPEN command"
    MOT->>DIAG: "Report shutter stall or LIN Dem event"
    DIAG->>ZCU: "B2280 DTC snapshot to ECU-PT-ECM as raw evidence"
  end
```

### Diagram 5 — Operational state machine (SWE.3)

Realises `REQ-AGS-EN-003`, `REQ-AGS-FN-003`, `REQ-AGS-PT-003`, `REQ-AGS-SF-004`.

```mermaid
stateDiagram-v2
  state "PARKED_ULTRA_LOW" as PARKED
  state "INIT_AND_SELFTEST" as INIT
  state "OPEN_HOLD" as OPEN
  state "CLOSURE_RAMP" as RAMP
  state "CLOSED_AERO" as CLOSED
  state "THERMAL_OPEN_OVERRIDE" as THERMAL
  state "OBSTRUCTION_REVERSAL" as REVERSE
  state "CRASH_LOCK_OPEN" as CRASH
  state "FAIL_OPEN_LIMP" as LIMP
  state "SERVICE_CALIBRATION" as SERVICE
  [*] --> PARKED
  PARKED --> INIT: "LIN wake 250 us to 5 ms or CAN FD wake"
  INIT --> OPEN: "Coding CRC and spring travel self-test pass"
  INIT --> LIMP: "Coding CRC or self-test failure"
  OPEN --> RAMP: "High speed cooling margin and no veto"
  RAMP --> CLOSED: "Target angle confirmed"
  RAMP --> OPEN: "Cooling demand or timeout"
  CLOSED --> OPEN: "Cooling override or crank shed"
  CLOSED --> THERMAL: "Actuator NTC above 95 degC"
  THERMAL --> OPEN: "Derated and opened"
  THERMAL --> LIMP: "Cut-out threshold 110 degC"
  RAMP --> REVERSE: "Obstruction current signature"
  REVERSE --> LIMP: "Second stall or repeated obstruction"
  CLOSED --> LIMP: "Stall LIN timeout or eFuse trip"
  OPEN --> CRASH: "PedImpactConf or AgsCrashOpen E2E and SecOC"
  RAMP --> CRASH: "PedImpactConf or AgsCrashOpen E2E and SecOC"
  CLOSED --> CRASH: "PedImpactConf or AgsCrashOpen E2E and SecOC"
  CRASH --> SERVICE: "Authenticated 0x29 reset and no active impact"
  LIMP --> SERVICE: "Fault cleared and authenticated reset"
  OPEN --> SERVICE: "Tester present and standstill under 5 km/h"
  SERVICE --> OPEN: "0x31 routine complete and CRC stored"
  SERVICE --> LIMP: "Calibration CRC invalid"
  OPEN --> PARKED: "IG off and sleep delay 2 to 5 s"
```

### 5.1 Cross-domain signal and service contract

All cycles, timeouts, byte orders and thresholds are *(illustrative)* / *(assumption)* unless a reference is given.

| Signal / service | Producer → consumer | Transport and protection | Cycle / timeout | Safe default |
|---|---|---|---|---|
| `CoolingOverrideReq`, `ThermalLimitFlag` | `ECU-PT-ECM` / `ECU-PT-TMS` / `ECU-EN-TSUP` → `ZCU-FL` → `ECU-BD-AGS` | CAN FD / SOME-IP gateway, E2E Profile 2 | 100 ms / 300 ms | OPEN |
| `AgsTargetAngle`, `VehicleSpeed`, `AmbientTemp`, `HoodClosedState`, `DriveModeState` | `HPC-CENTRAL`, `ZCU-FL` → `ECU-BD-AGS` | CAN FD E2E Profile 2 + counter | 100 ms / 300 ms | OPEN |
| `AgsCrashOpen`, `PedImpactConf` | `ECU-CH-CRASH`, `ECU-CH-PED-PROT` → `ZCU-FL` → `ECU-BD-AGS` | CAN FD E2E Profile 5 + SecOC MAC/freshness plus discrete hardwired de-energise [Ref 6] | Event / 100 ms *(assumption)* | LOCK OPEN until authenticated reset |
| `AgsCmd`, `AgsReversalCmd` | `ECU-BD-AGS` → LIN smart shutter and aero-flap NADs | LIN 2.2A / ISO 17987, 19.2 kbit/s, enhanced checksum + payload counter [Ref 4, Ref 5] | 50 ms / 150 ms | Responder spring-return OPEN |
| `AgsPosition`, `AgsStatus`, `AgsFaultBitmap`, `AgsThermalEvidence`, `AgsShedAck` | `ECU-BD-AGS` → `ZCU-FL`, `ECU-PT-ECM` / `PCM`, `HPC-CENTRAL` | CAN FD E2E Profile 2, SOME/IP via gateway | 200 ms / 500 ms | Report fault; no MIL/IUPR or hood/restraint signal published |
| UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` | `ECU-SY-DCM` → `ZCU-FL` and LIN NAD | DoIP + `0x27` SecurityAccess or `0x29` Authentication gate, UDSonLIN `0x3C`/`0x3D` [Ref 7, Ref 13] | P2 50 ms, P2* 5000 ms, S3 5000 ms, N_As 1000 ms *(standard)* | Deny writes, preserve OPEN safe state |

### 5.2 Scheduling and resource budget

| OS task / runnable | Period *(illustrative)* | Priority | Partition | WCET budget *(illustrative)* | SWC owner |
|---|---|---|---|---|---|
| `10ms_ObstructionSense` (current signature and reversal guard) | 10 ms | Medium | QM non-ASIL; actuator node local | 0.6 ms | `SWC-BD-AGS-MOTION` |
| `50ms_AgsCmdAndLinTx` (position ramp, LIN schedule) | 50 ms | Medium | QM non-ASIL | 1.2 ms | `SWC-BD-AGS-MOTION` |
| `100ms_CommandInput` (E2E/SecOC status, crash veto, cooling demand) | 100 ms | Medium-High for veto gate | QM with ASIL-B FFI interface | 1.0 ms | `SWC-BD-AGS-ARBIT`, `SWC-BD-AGS-THERM` |
| `200ms_DiagAndPublish` (Dem, UDS, status PDU, raw evidence mirror) | 200 ms | Low | QM non-ASIL | 1.8 ms | `SWC-BD-AGS-DIAG` |
| Background (NVM, CRC, sleep coordination) | Event | Lowest | QM non-ASIL | 2.0 ms | `SWC-BD-AGS-DIAG` |

Flash/RAM budget: 56 KB flash and 16 KB RAM *(illustrative)* in `ZCU-FL` QM partition plus 32 KB flash / 8 KB RAM *(illustrative)* in the LIN actuator responder; static allocation only, no heap; CPU budget capped to protect ASIL-B/D `ZCU-FL` timing partitions.

---

## 6. Per-SWC Detailed Design

Four SWCs implement `ECU-BD-AGS` with explicit AUTOSAR CP partitioning: `SWC-BD-AGS-ARBIT`, `SWC-BD-AGS-MOTION`, `SWC-BD-AGS-THERM` and `SWC-BD-AGS-DIAG`. All cycles, thresholds, currents and DTC/DID/RID numbers in Section 6 are *(illustrative)* / *(assumption)* unless tied to a numbered reference.

### 6.1 `SWC-BD-AGS-ARBIT` — Aero/Thermal Command Arbiter and Veto Gate

**Role / ASIL:** QM with ASIL-B FFI interface. **Status**: Approved · `**Implements**: REQ-AGS-FN-001, REQ-AGS-SF-001, REQ-AGS-SF-004, REQ-AGS-IF-001`. AUTOSAR CP: `100ms_CommandInput`, RTE ports `AgsTargetAngle`, `CoolingOverrideReq`, `AgsCrashOpen`, `PedImpactConf`, `DriveModeState`, `HoodClosedState`, `AgsCmdOut`.

#### Diagram 6 — `SWC-BD-AGS-ARBIT` block architecture (SWE.2)

```mermaid
flowchart TD
  SPD["VehicleSpeed and DriveModeState"] --> PRIO["Aero closure opportunity calculator"]
  THRM["ThermalAllowance from cooling supervisor"] --> PRIO
  CRASH["AgsCrashOpen PedImpactConf and HoodClosedState"] --> VETO["Crash and pedestrian veto gate"]
  E2E["E2E Profile 2 and SecOC status"] --> VALID["Freshness and authenticity gate"]
  VALID --> VETO
  PRIO --> VETO
  VETO --> LIMIT["Bounded target angle and rate limiter"]
  VETO --> OPEN["Fail-open output command"]
  LIMIT --> OUT["RTE AgsCmdOut to motion control"]
  OPEN --> OUT
```

#### Diagram 7 — `SWC-BD-AGS-ARBIT` decision flowchart (SWE.3)

```mermaid
flowchart TD
  IN["Receive speed cooling allowance and veto signals"] --> AUTH{"E2E and SecOC valid"}
  AUTH -->|"No"| OPEN["Command OPEN and set closure inhibit"]
  AUTH -->|"Yes"| VETO{"Crash pedestrian or hood-open veto"}
  VETO -->|"Yes"| OPEN
  VETO -->|"No"| ALLOW{"Cooling allowance above calibrated margin"}
  ALLOW -->|"No"| OPEN
  ALLOW -->|"Yes"| SPEED{"Speed above closure threshold 60 km/h"}
  SPEED -->|"No"| OPEN
  SPEED -->|"Yes"| RATE{"Rate limit within calibrated ramp"}
  RATE -->|"No"| CLIP["Clip target angle ramp"]
  RATE -->|"Yes"| OUT["Publish bounded AgsCmdOut"]
  CLIP --> OUT
```

#### Diagram 8 — `SWC-BD-AGS-ARBIT` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant CRASH as "ECU-CH-CRASH and ECU-CH-PED-PROT"
  participant ZCU as "ZCU-FL gateway and hardwired veto"
  participant ARB as "SWC-BD-AGS-ARBIT"
  participant MOT as "SWC-BD-AGS-MOTION"
  CRASH->>ZCU: "PedImpactConf E2E Profile 5 and SecOC MAC"
  ZCU->>ARB: "RTE veto with authenticity status"
  alt No active impact and cooling margin valid
    ARB->>MOT: "Bounded AgsCmdOut closure target"
    MOT-->>ARB: "Position confirmation"
  else Impact confidence or communication loss
    ZCU->>ZCU: "Assert discrete hardwired fail-open enable"
    ARB->>MOT: "Immediate OPEN and latch closure inhibit"
  end
```

### 6.2 `SWC-BD-AGS-MOTION` — Actuator Drive, Position Loop and Obstruction Detection

**Role / ASIL:** QM with FFI interface. **Status**: Approved · `**Implements**: REQ-AGS-FN-001, REQ-AGS-FN-003, REQ-AGS-PT-001, REQ-AGS-PT-002, REQ-AGS-EN-002`. AUTOSAR CP: `10ms_ObstructionSense` + `50ms_AgsCmdAndLinTx`, RTE ports `AgsCmdOut`, `AgsPosition`, `MotorCurrent`, `ActuatorNtc`, `AgsFaultOut`.

#### Diagram 9 — `SWC-BD-AGS-MOTION` block architecture (SWE.2)

```mermaid
flowchart TD
  CMD["RTE AgsCmdOut target angle"] --> RAMP["Bounded position ramp generator"]
  POS["Hall and potentiometer position feedback"] --> PLAUS["Dual-channel position plausibility"]
  CUR["Motor current signature and eFuse sense"] --> OBST["Obstruction and stall detector"]
  NTC["Actuator NTC temperature"] --> DERATE["Thermal current derate gate"]
  PLAUS --> CTRL["Closed-loop position and H-bridge command"]
  RAMP --> CTRL
  OBST --> CTRL
  DERATE --> CTRL
  CTRL --> LIN["LIN enhanced checksum and counter frame"]
  OBST --> DEM["Dem obstruction and stall events"]
  CTRL --> FB["RTE AgsPosition and AgsFaultOut"]
```

#### Diagram 10 — `SWC-BD-AGS-MOTION` decision flowchart (SWE.3)

```mermaid
flowchart TD
  START["Build actuator drive request"] --> VETO{"Closure inhibit or fail-open active"}
  VETO -->|"Yes"| OPEN["De-energise H-bridge and command OPEN"]
  VETO -->|"No"| PLAUS{"Position channels plausible"}
  PLAUS -->|"No"| OPEN
  PLAUS -->|"Yes"| THERM{"NTC below 95 degC and eFuse nominal"}
  THERM -->|"No"| DERATE["Derates drive then isolate at 110 degC"]
  THERM -->|"Yes"| OBST{"Current signature below obstruction threshold"}
  OBST -->|"No"| REV["Single reversal then OPEN and latch inhibit"]
  OBST -->|"Yes"| CONF{"Responder checksum counter and angle confirmed"}
  CONF -->|"No"| ISO["Isolate drive and report LIN timeout or stall DTC"]
  CONF -->|"Yes"| SEND["Send bounded LIN actuator frame"]
  DERATE --> DEM["Report Dem thermal event"]
  REV --> DEM
  ISO --> DEM
```

#### Diagram 11 — `SWC-BD-AGS-MOTION` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant ARB as "SWC-BD-AGS-ARBIT"
  participant MOT as "SWC-BD-AGS-MOTION"
  participant NODE as "LIN smart shutter responder"
  participant EFUSE as "Aero eFuse and crash veto"
  ARB->>MOT: "AgsCmdOut bounded closure target"
  MOT->>EFUSE: "Read current sense and trip status"
  MOT->>NODE: "LIN actuator frame with counter and enhanced checksum"
  NODE-->>MOT: "Position Hall and potentiometer motor current NTC"
  alt Obstruction current spike or stall
    MOT->>NODE: "Single reversal then OPEN command"
    MOT->>EFUSE: "De-energise aero H-bridge only"
    MOT->>MOT: "Latch closure inhibit until authenticated reset"
  else Position confirmed
    MOT-->>ARB: "AgsPosition confirmed"
  end
```

### 6.3 `SWC-BD-AGS-THERM` — Cooling Margin and Thermal Derate Supervisor

**Role / ASIL:** QM. **Status**: Approved · `**Implements**: REQ-AGS-FN-002, REQ-AGS-SF-003, REQ-AGS-CF-003`. AUTOSAR CP: `100ms_CommandInput`, RTE ports `CoolantTemp`, `OilTemp`, `ChargeAirTemp`, `BatteryTemp`, `AmbientTemp`, `TowingLoadFlag`, `ThermalAllowance`, `AgsThermalEvidence`.

#### Diagram 12 — `SWC-BD-AGS-THERM` block architecture (SWE.2)

```mermaid
flowchart TD
  COOL["Coolant oil and charge-air temperatures"] --> FUSE["Worst-case thermal margin estimator"]
  BATT["Battery temperature from ECU-EN-TSUP"] --> FUSE
  AMB["Ambient temperature and towing load"] --> FUSE
  CAL["CRC-checked thermal derate calibration"] --> FUSE
  FUSE --> HYST["Hysteresis and cooling override latch"]
  HYST --> ALLOW["ThermalAllowance to arbiter"]
  HYST --> EVID["Raw AgsThermalEvidence to powertrain"]
```

#### Diagram 13 — `SWC-BD-AGS-THERM` decision flowchart (SWE.3)

```mermaid
flowchart TD
  IN["Read thermal inputs and calibration CRC"] --> CRC{"Derate map CRC valid"}
  CRC -->|"No"| SAFE["Use conservative default and force full OPEN allowance"]
  CRC -->|"Yes"| MARGIN{"Any temperature within calibrated closure guard band"}
  MARGIN -->|"Yes"| OPEN["ThermalAllowance zero and cooling override latch"]
  MARGIN -->|"No"| HYST{"Margin above hysteresis for closure"}
  HYST -->|"No"| HOLD["Hold current allowance"]
  HYST -->|"Yes"| GRANT["Grant bounded closure allowance"]
  OPEN --> EVID["Publish AgsThermalEvidence to ECU-PT-ECM"]
  HOLD --> EVID
  GRANT --> EVID
  SAFE --> EVID
```

#### Diagram 14 — `SWC-BD-AGS-THERM` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant ECM as "ECU-PT-ECM and ECU-PT-TMS"
  participant TSUP as "ECU-EN-TSUP"
  participant THERM as "SWC-BD-AGS-THERM"
  participant ARB as "SWC-BD-AGS-ARBIT"
  ECM->>THERM: "Coolant oil charge-air temperature and towing flag"
  TSUP->>THERM: "Battery temperature and cooling request"
  THERM->>THERM: "Evaluate worst-case margin and hysteresis"
  alt Thermal margin low or calibration CRC invalid
    THERM->>ARB: "ThermalAllowance zero and cooling override"
    THERM->>ECM: "Raw AgsThermalEvidence open request"
  else Thermal margin sufficient
    THERM->>ARB: "Bounded closure allowance"
  end
```

### 6.4 `SWC-BD-AGS-DIAG` — Faults, UDS, Coding and Sleep Supervisor

**Role / ASIL:** QM. **Status**: Approved · `**Implements**: REQ-AGS-DI-001..003, REQ-AGS-SE-002..003, REQ-AGS-PT-003, REQ-AGS-CF-001, REQ-AGS-EN-003`. AUTOSAR CP: Dem/FiM/Dcm/NvM integration, UDSonLIN gateway, RXSWIN readout, parked-current coordination.

#### Diagram 15 — `SWC-BD-AGS-DIAG` block architecture (SWE.2)

```mermaid
flowchart TD
  EV["Dem events from arbiter motion and thermal SWCs"] --> FIM["FiM closure inhibition"]
  UDS["DoIP UDS 0x27 or 0x29 gate"] --> DCM["Dcm session coding and routine handler"]
  DCM --> ROUT["0x31 spring travel pinch and end-stop routines"]
  DCM --> GW["UDSonLIN 0x3C 0x3D NAD gateway"]
  DCM --> NVM["NvM coding calibration and RXSWIN"]
  FIM --> NVM
  ROUT --> NVM
  GW --> NODE["LIN smart shutter responder"]
  FIM --> PUB["AgsFaultBitmap and sleep request"]
```

#### Diagram 16 — `SWC-BD-AGS-DIAG` decision flowchart (SWE.3)

```mermaid
flowchart TD
  EV["Fault event or diagnostic request"] --> AUTH{"0x27 or 0x29 authorisation valid"}
  AUTH -->|"No"| NRC["Return NRC 0x33 and log security event"]
  AUTH -->|"Yes"| INTERLOCK{"Standstill hood closed and no crash event"}
  INTERLOCK -->|"No"| NRC2["Return NRC 0x22"]
  INTERLOCK -->|"Yes"| CRC{"Coding calibration and RXSWIN CRC valid"}
  CRC -->|"No"| LIMP["Force OPEN coding and DTC B2280-07"]
  CRC -->|"Yes"| RUN["Execute 0x31 routine store result and CRC"]
  RUN --> SLEEP{"No activity after sleep delay"}
  SLEEP -->|"Yes"| PARK["Enter parked ultra-low-current OPEN state"]
```

#### Diagram 17 — `SWC-BD-AGS-DIAG` sequence diagram (SWE.2 / ITP)

```mermaid
sequenceDiagram
  participant TST as "Authorised tester over DoIP"
  participant DCM as "ECU-SY-DCM and SWC-BD-AGS-DIAG"
  participant ZCU as "ZCU-FL diagnostic gateway"
  participant NODE as "LIN smart shutter responder NAD"
  TST->>DCM: "0x29 Authentication APCE certificate"
  DCM-->>TST: "Positive response and session key"
  TST->>DCM: "0x31 RoutineControl fail-open travel and pinch learn"
  DCM->>DCM: "Check standstill hood closed and no crash veto"
  DCM->>ZCU: "UDSonLIN 0x3C routed to shutter NAD"
  ZCU->>NODE: "0x3C segmented request"
  NODE-->>ZCU: "0x3D travel current signature result"
  ZCU-->>DCM: "Routed response"
  DCM->>DCM: "Store pass fail and CRC in NvM"
  DCM-->>TST: "0x31 positive response"
```

### 6.5 SWE.4 code-level design guard (MISRA C:2025 / CERT C)

QM aero writes are strictly bounded and cannot address ASIL-B/D hood, crash or restraint ports; static allocation, bounded loops, dual-inverted enable and E2E/SecOC guard before any H-bridge enable are enforced *(illustrative pattern)*.

```c
/* SWE4-AGS-001: defensive fail-open shutter command guard, MISRA C:2025 / CERT C style */
typedef struct {
    uint16_t target_angle;
    uint8_t  counter;
    uint8_t  e2e_status;
    uint8_t  secoc_status;
    uint8_t  obstruction_latch;
} AgsCommandType;

static uint32_t g_ags_enable_primary;   /* 0xA55A5AA5U = commanded closure permitted */
static uint32_t g_ags_enable_inverse;   /* 0x5AA5A55AU = inverse of primary */

static boolean AGS_IsSafeEnable(void) {
    return ((g_ags_enable_primary == 0xA55A5AA5U) &&
            (g_ags_enable_inverse == 0x5AA5A55AU));
}

static Std_ReturnType AGS_ApplyCommand(const AgsCommandType *cmd,
                                       boolean crash_veto,
                                       boolean cooling_override) {
    Std_ReturnType ret = E_NOT_OK;
    uint16_t safe_angle = AGS_ANGLE_OPEN_DEFAULT;
    if (cmd == NULL_PTR) {
        Dem_ReportErrorStatus(AGS_DEM_NULL_CMD, DEM_EVENT_STATUS_FAILED);
        return E_NOT_OK;
    }
    if ((FALSE == crash_veto) && (FALSE == cooling_override) &&
        (FALSE == cmd->obstruction_latch) && (E2E_OK == cmd->e2e_status) &&
        (SECOC_OK == cmd->secoc_status) && (TRUE == AGS_IsSafeEnable()) &&
        (cmd->target_angle <= AGS_ANGLE_MAX)) {
        safe_angle = cmd->target_angle;
    } else {
        Dem_ReportErrorStatus(AGS_DEM_VETO_OR_E2E, DEM_EVENT_STATUS_FAILED);
    }
    /* Bounded fixed-count loop over compiled aero channels; ASIL ports never referenced */
    for (uint8_t i = 0U; i < AGS_CHANNEL_COUNT; ++i) {
        (void)AGS_WriteChannelAngle(i, safe_angle);
    }
    ret = E_OK;
    return ret;
}
```

---

## 7. Consolidated Failure Modes, DTC and UDS Matrix

All DTC hex codes, DID/RID numbers and thresholds are *(illustrative)*. DTC status bits, snapshot records and UDS negative responses follow [Ref 7]; UDSonLIN routing follows [Ref 13].

| DTC *(illustrative)* | Failure mode | Detection | Safe reaction | UDS evidence |
|---|---|---|---|---|
| `B2280-00` | Active aerodynamics aggregate failure | Aggregated QM fault | All channels spring-return OPEN | `0x19 0x02`, `0x22 0xF280` |
| `B2280-01` | Command E2E/SecOC or LIN response timeout | CRC, counter, Data-ID, MAC, 150 ms LIN / 300 ms CAN FD | Command OPEN, latch closure inhibit | `0x22 0xF281` last valid command |
| `B2280-02` | Shutter stall, obstruction or pinch detected | Current-signature threshold + position stall window *(illustrative)* | One reversal then OPEN, latch closure inhibit | `0x31 0x0402`, `0x22 0xF282` |
| `B2280-03` | Motor open/short or eFuse I2t overcurrent trip | H-bridge current sense + eFuse analog sense | De-energise affected channel only; OPEN | `0x22 0xF283` supply snapshot |
| `B2280-04` | Actuator driver overtemperature | NTC + thermal model | Derate then cut off at 110 degC *(illustrative)* | `0x22 0xF284` |
| `B2280-05` | Position sensor implausible or end-stop mismatch | Dual Hall/potentiometer cross-check | OPEN, closure inhibit | `0x31 0x0403`, `0x22 0xF282` |
| `B2280-06` | Spring fail-open self-test or travel time failure | EOL/power-down travel measurement >300 ms *(assumption)* | Force OPEN, service lockout | `0x31 0x0401` |
| `B2280-07` | Variant coding, calibration or RXSWIN CRC invalid | NVM CRC at boot and runtime | Default-to-OPEN coding | `0x27`/`0x29` gated `0x2E` |
| `B2280-08` | Supply undervoltage, crank shed or watchdog | Voltage monitor + WdgM | OPEN, ASIL hood/crash rails unaffected | `0x22 0xF283` |
| `B2280-09` | Discrete crash/pedestrian fail-open line fault | Hardwired line plausibility vs CAN FD confidence | LOCK OPEN, report to `ECU-CH-CRASH` | `0x19 0x0A`, `0x22 0xF285` |
| `U0140` | Lost communication with zone / powertrain master | Heartbeat timeout 300 ms *(illustrative)* | Hold OPEN then sleep | `0x19 0x0A` |

UDS services: `0x10`, `0x11`, `0x14`, `0x19`, `0x22`, `0x27` SecurityAccess, `0x28`, `0x29` Authentication, `0x2E`, `0x31`, `0x3E`, `0x85` [Ref 7]. **`0x27` and `0x29` are distinct ISO 14229-1:2026 services**: `0x27` is seed-and-key SecurityAccess for legacy routine protection; `0x29` is certificate-based Authentication (APCE / ACR) preferred for PKI workshop and UN R156 SUMS workflows [Ref 7, Ref 11, Ref 12]. P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(standard)*. Gateway routing over DoIP and UDSonLIN `0x3C`/`0x3D` with classic checksum on diagnostic frames and N_As 1000 ms [Ref 13].

**Calibration ledger *(assumption / open OEM sign-off)*:** spring-return travel time and stall current threshold; obstruction current-signature window vs ice/snow/leaf/debris discrimination; cooling-margin guard bands and hysteresis per variant; closure angle vs vehicle-speed CO2 benefit map; UN R154 / UN R83 test-cycle correlation; UN R127 / GSR frontal pedestrian non-interference and active-hood deployment clearance; `ZCU-FL` FFI timing/power budget with ASIL-B/D partitions; eFuse I2t vs harness gauge; LIN NAD/LDF and UDSonLIN route map; production DTC/DID/RID numbers; per-approval RXSWIN register [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §6 item 19.

---

## Reality Cross-Check

- **Logical function plus persistent smart edge node (D4 `G-02`).** [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 19 records that D4 `G-02` confirms persistent smart edge ECUs alongside ZCUs and that none of the 29 `ECU-BD-*` IDs or D1 IDs owns active grille shutter, air-flap or aerodynamic drag actuation with its own LIN/CAN edge node and fail-open default. `ECU-BD-AGS` is therefore modelled as a `ZCU-FL` QM policy/controller plus a sealed LIN responder actuator with mechanical spring-return OPEN, not as a second body domain ECU [Ref 16].
- **Regulatory citation discrepancy in the discovery audit (open correction).** The audit row cites `EUR-Lex 2025/1871` as "UN R154 (light-vehicle emissions / energy efficiency)". Cross-checking the repository's 2026-12-26 evidence ledger shows `Commission Delegated Regulation (EU) 2025/1871` concerns eCall backup-power verification, whereas **UN R154 [2026/1130]** is the criteria-emissions, WLTP and OBD regulation and **UN R83** is the earlier emissions/OBD regulation [Ref 1, Ref 2, Ref 3, Ref 20]. This dossier cites the audit URL as discovery provenance but anchors normative OBD/emissions ownership to UN R154 [2026/1130] and UN R83; the main agent should correct the audit's citation in a separate pass (no edit made here, per file ownership).
- **Emissions and CO2 test basis vs OBD ownership (D1 `G-03`).** UN R154 [2026/1130] §5.10 / Annex C5 and UN R83 §4.10 require lifetime OBD with unencrypted in-use-performance data owned by the homologated emissions controller [Ref 1, Ref 2, Ref 3]. Shutter closure is motivated by CO2 and fuel-consumption test cycles, but `ECU-BD-AGS` supplies only raw position/thermal/obstruction evidence to `ECU-PT-ECM` / `PCM` and **never** asserts MIL, readiness or IUPR counters. Any claim of a specific WLTP CO2 gain is *(assumption)* pending vehicle-level wind-tunnel and type-approval correlation.
- **Pedestrian protection interaction.** Front-end active grille shutters sit in the pedestrian lower-leg and upper-leg impact zone; UN R127 pedestrian safety under EU General Safety Regulation (EU) 2019/2144 and market-specific active-hood deployment impose non-interference and hard-point constraints [Ref 17]. `ECU-BD-AGS` enforces E2E/SecOC plus discrete hardwired fail-open on `PedImpactConf` / `AgsCrashOpen` from `ECU-CH-CRASH` / `ECU-CH-PED-PROT`, and locks OPEN until authenticated service reset. **No numeric injury-criterion or head/legform test result is claimed**; the exact UN R127 edition, applied test zones, shutter position during type approval and active-hood clearance envelope remain an open OEM homologation item *(assumption)*.
- **QM with FFI, not a claimed safety goal.** Catalogue discovery gives no ASIL for `ECU-BD-AGS`; QM classification with an ASIL-B/D FFI interface toward `ZCU-FL` crash/hood partitions is *(assumption pending OEM HARA)*. ISO 26262-9:2018 Clause 5.4.9 / Table 1 dependent-failure analysis covers shared KL30, LIN, clock and front-fascia mounting; ISO 21448:2022 SOTIF is applied *(assumption)* to non-fault functional insufficiencies (icing, debris, towing, high ambient) that can lead to unintended closure or cooling-loss behaviour [Ref 8, Ref 9, Ref 10].
- **LIN/UDSonLIN diagnostics and update lifecycle.** LIN 2.2A / ISO 17987 enhanced checksum applies to application frames while `0x3C`/`0x3D` diagnostic frames always use classic checksum, with UDSonLIN N_As 1000 ms and the `ZCU-FL` LIN commander as diagnostic gateway [Ref 4, Ref 5, Ref 13]. `0x27` SecurityAccess and `0x29` Authentication are distinct per ISO 14229-1:2026; UN R156 01 series (in force 2026-06-04) requires per-approval RXSWIN protection and verified rollback [Ref 7, Ref 11, Ref 12].
- **Evidence retrieval and residual gaps.** Four `websearch` calls on 2026-12-26 returned HTTP 429 rate limiting; the `ctx_index` fallback was executed against the EUR-Lex and UNECE primary URLs (EUR-Lex client-rendered, UNECE PDF 403 via proxy), so external text could not be re-read live. Normative references below are the primary URLs already retrieved and verified in this repository's 2026-12-26 evidence corpus, plus the two URLs printed in [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 19. Open items: actuator torque/pinch calibration, thermal derate maps, aerodynamic/CO2 test correlation, UN R127 applicability, production DTC/DID/RID numbers, and `ZCU-FL` FFI timing/power evidence.

---

## References

1. UNECE / EUR-Lex. [UN Regulation No. 154 [2026/1130] — criteria emissions, WLTP and OBD, §5.10 and Annex C5](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202601130) and [UNECE R154r3am1E Annex C5](https://unece.org/sites/default/files/2025-02/R154r3am1E_0.pdf) (accessed 2026-12-26).
2. EUR-Lex. [Regulation (EU) 2025/1871 — cited as UN R154 in missing-ecu-discovery.md §2 row 19 (discovery provenance only; see Reality Cross-Check)](https://eur-lex.europa.eu/eli/reg/2025/1871/oj) (accessed 2026-12-26).
3. UNECE. [UN Regulation No. 83 Revision 5 Amendment 17 — emissions and OBD, §4.10 and Annex 11 IUPR](https://unece.org/sites/default/files/2024-07/R083r5am17e.pdf) (accessed 2026-12-26).
4. LIN-CiA. [LIN Specification Package 2.2A](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [LIN standards overview](https://lin-cia.org/standards) (accessed 2026-12-26).
5. ISO. [ISO 17987-3:2025 — Road vehicles, Local Interconnect Network (LIN), Part 3: Protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
6. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf), [AUTOSAR_CP_SWS_E2ELibrary R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf) and [AUTOSAR_FO_PRS_SecOcProtocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_SecOcProtocol.pdf) (accessed 2026-12-26).
7. ISO. [ISO 14229-1:2026 — Unified diagnostic services (UDS) application layer, `0x27` SecurityAccess vs `0x29` Authentication](https://www.iso.org/standard/87962.html) (accessed 2026-12-26).
8. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses, Clause 5.4.9 / Table 1 and dependent failure analysis](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) and [ISO 26262-6:2018 — software level](https://www.iso.org/standard/68388.html) (accessed 2026-12-26).
9. ISO. [AUTOSAR / ISO 26262 FFI background — mixed-criticality partitioning reference](https://iso26262.academy/features/concepts/hypervisors-mixed-criticality) (accessed 2026-12-26).
10. ISO. [ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF)](https://www.iso.org/standard/69706.html) (accessed 2026-12-26).
11. ISO/SAE. [ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering](https://www.iso.org/standard/70918.html) and EUR-Lex. [UN R155 [2025/5]](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng) (accessed 2026-12-26).
12. UNECE. [ECE/TRANS/WP.29/2025/142 — UN R156 01 series (SUMS, in force 2026-06-04)](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) (accessed 2026-12-26).
13. ISO. [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7 sample text (`0x3C`/`0x3D`, NAD, classic checksum)](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [UDSonLIN timing reference (N_As 1000 ms)](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
14. ISO. [ISO 16750-2:2023 — Road vehicles, environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
15. Low-Iq automotive electronics design references: [low quiescent-current design note SSZT115](https://www.ti.com/lit/ta/sszt115/sszt115.pdf) and [SLVAFN1 low-Iq sleep reference](https://www.ti.com/document-viewer/lit/html/SLVAFN1/GUID-5E54AC1F-2A51-466F-A622-F98558154571) (accessed 2026-12-26).
16. Discovery and D4 placement evidence: [missing-ecu-discovery.md](../audits/missing-ecu-discovery.md) §2 row 19, §2.1 and §6 item 19, and [04-body-comfort-lighting.md](../domains/04-body-comfort-lighting.md) `G-02` (accessed 2026-12-26).
17. EUR-Lex. [Regulation (EU) 2019/2144 — General Safety Regulation (pedestrian safety / UN R127 framework)](https://eur-lex.europa.eu/eli/reg/2019/2144/oj) and UNECE. [Vehicle regulations portal (UN R127 pedestrian safety)](https://unece.org/transport/vehicle-regulations) (accessed 2026-12-26).
18. UNECE. [UN R10 07 series, R10r6am4e — EMC](https://unece.org/sites/default/files/2025-10/R10r6am4e.pdf) (accessed 2026-12-26).
19. Automotive smart high-side switch public product documentation: [automotive eFuse with adjustable current trip and I2t wire protection](https://www.infineon.com/products/power/efuses/automotive/profet-wire-guard-12v-automotive) (accessed 2026-12-26).
20. EUR-Lex. [Commission Delegated Regulation (EU) 2025/1871 — eCall backup-power verification (cited to document the UN R154 mis-citation)](https://eur-lex.europa.eu/eli/reg_del/2025/1871/oj/eng) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Canonical ECU master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 domain V-Model specification](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [ADR-005 diagram standard](../../../adr/ADR-005-mermaid-and-sysml-v2-diagram-standard.md) · [Wave B discovery audit](../audits/missing-ecu-discovery.md) · [sibling ECU-BD-AMB](./ecu-bd-amb.md) · [sibling ECU-CH-PED-PROT](./ecu-ch-ped-prot.md).

*End of dossier. Local tooling references (`spec-kit`, `spec-kit-v-model`, `validate-mermaid.mjs`, `check_repo.mjs`) are plain-code only; all relative links resolve within the published handbook.*

