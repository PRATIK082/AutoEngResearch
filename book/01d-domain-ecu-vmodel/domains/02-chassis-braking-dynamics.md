# D2 — Chassis, Braking & Dynamics: Spec Kit + V-Model Domain Specification

**Layer:** `01d` — living engineering handbook · **Domain:** D2 (22 canonical IDs)  
**Status:** Active derivation on `research/domain-ecu-vmodel-deep-research`; all `**Status**: Approved` gates are *target* V-Model gates pending OEM HARA and HIL sign-off *(assumption)*.  
**Parent:** [01d domain handbook](../README.md)  
**Baselines:** [Canonical ECU master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D2 architecture engineering detail](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md) · [SDV architecture overview](../../01c-sdv-zonal-architecture/sdv-architecture-overview.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md)

**Scope and sourcing rule.** This specification covers **all 22 canonical `ECU-CH-*` IDs** from the master catalogue §3 and derives a Spec Kit feature (`FEAT-CH-VMODEL-D2`) through DOM → SYS.1 → SYS.2 → HWE → SWE.1 → SWE.2 → SWE.3 → SWE.4 with paired ATP / STP / ITP / UTP verification plans. Every ASIL, FTTI, cycle time, latency, debounce, current, power, memory and temperature value is either traced to a cited public standard/source in `## References` or explicitly marked *(illustrative)* / *(assumption)*. All relative links resolve to repository files; all local-only toolchains are referenced in plain code, never as links.

---

## 1. Spec Kit Feature Scope, Gates and Standards Anchors

### 1.1 Spec Kit feature charter

| Field | Value |
|---|---|
| Feature ID | `FEAT-CH-VMODEL-D2` (constitution: safety-first, failed-element-safe, deterministic real-time, traceability complete) |
| Spec Kit artifact chain | `spec.md` (UC-CH-* + REQ-CH-*) → `plan.md` (SYS.2/HWE/ARCH) → `tasks.md` (SWC/MOD/UTP) → v-model `requirements`, `acceptance`, `hazard-analysis`, `system-design`, `system-test`, `architecture-design`, `integration-test`, `module-design`, `unit-test`, `trace` |
| V-Model ID schema | `REQ` / `ATP` / `SYS` / `STP` / `HAZ` / `ARCH` / `ITP` / `MOD` / `UTP`, with `**Status**: Approved` gate on each artifact |
| Regulatory scope | UN R13, UN R13-H (service/secondary/parking braking, ABS, ESC, ADS braking), UN R152 (AEBS), UN R155/R156 (CSMS/SUMS), UN R10 (EMC) |
| Functional safety | ISO 26262:2018 Parts 2–9 (HARA, Safety Goal, TSR, SSR, ASIL decomposition Table 1, DFA Clause 7, FFI) |
| SOTIF | ISO 21448:2022 (ODD, functional insufficiencies, triggering conditions, known/unknown hazardous scenarios) for `ECU-CH-CA` |
| Cybersecurity | ISO/SAE 21434:2021 TARA, SecOC / MACsec / HSM / authenticated diagnostics (UDS `0x27`, `0x29`) |
| Environmental | LV 124, ISO 16750 (load dump, crank dip, thermal, vibration), UN R10 EMC |
| Placeholder tokens | `spec-kit` and `spec-kit-v-model` are local-only tools: plain-code references only |

### 1.2 Placement gates G1–G5 (unchanged from baseline)

| Gate | Decision criterion | Chassis consequence |
|---|---|---|
| `G1` | ASIL-D / FTTI < 20 ms / fail-safe actuator loop *(illustrative threshold from baseline)* | Dedicated `SAFETY-ISLAND` or `EDGE-LOCAL` ECU; no Ethernet/ZCU dependency in the closed loop |
| `G2` | Regional I/O, LIN/CAN FD local bus, high channel count, local power switching | ZCU host for suspension, damping, roll, camber, TPMS and EPB actuator I/O |
| `G3` | Cross-zone fusion, optimisation, ADAS planning, OTA orchestration | `ECU-CH-CA` prediction/MRM on `HPC-ADAS`; final actuation gate remains in D2 |
| `G4` | Safety redundancy or OEM variant portability requiring shared/isolated capacity | Independent `BBW-RED` supply/clock/bus; hardware-isolated ASIL-D partitions in `ZCU-RL`/`ZCU-FL`; direct ADAS safety channel into `EPS` |
| `G5` | Legacy supplier black-box algorithm with certified ASIL | Keep dedicated ECU or reuse certified algorithm inside `EBCM`, integrated through secured gateway |

### 1.3 Primary-source reality anchors

- **ASIL decomposition (ISO 26262-9:2018 Table 1 / Clause 5):** ASIL D may be decomposed only as `D(D) + QM(D)`, `C(D) + A(D)` or `B(D) + B(D)`; ASIL C as `C(C) + QM(C)` or `B(C) + A(C)`; ASIL B as `B(B) + QM(B)` or `A(B) + A(B)`; ASIL A as `A(A) + QM(A)` ([ISO 26262-9:2018 preview](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf), accessed 2026-12-26; [TI ASIL decomposition overview](https://www.ti.com/lit/fs/sway028/sway028.pdf), accessed 2026-12-26). Safety goals themselves are never decomposed; the claim of sufficient independence must be supported by dependent failure analysis (DFA, Clause 7) covering common-cause and cascading failures ([Infineon ASIL decomposition summary](https://community.infineon.com/t5/Knowledge-Base-Articles/ASIL-decomposition-ISO-26262/ta-p/852405), accessed 2026-12-26). Accordingly, `ECU-CH-BBW` + `ECU-CH-BBW-RED` are treated as `B(D) + B(D)` **only after** DFA proves independent supply, clock, bus and actuator paths; otherwise the full original ASIL D is inherited by both channels.
- **UN R13-H braking performance (M1):** Type-0 service braking minimum mean fully developed deceleration **6.43 m/s²** and pedal force **50 daN** at 100 km/h, secondary braking **2.44 m/s²**, parking brake hold on a **20 % gradient**, stopping-distance formula `s <= 0.1v + 0.0060v^2` (v in km/h), brake response time from pedal actuation to prescribed performance on the worst axle **<= 0.6 s**, ABS adhesion utilisation **epsilon >= 0.75** on ~0.3 and ~0.8 friction surfaces, and ESC must apply braking torque **individually to all four wheels** ([EUR-Lex 42025X0003 Table 3](https://eur-lex.europa.eu/eli/reg/2025/3/oj), accessed 2026-12-26; [UN R13-H Rev.3 Annex 3 (braking tests), Annex 6 (ABS) and Annex 9 Part A (ESC)](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2015/R13hr3e_.pdf), accessed 2026-12-26; [UN R13-H 2026 amendment text](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202600502), accessed 2026-12-26; [public R13-H requirement summary](https://www.lovguiden.dk/en/det-offentlige/eur-lex-eu-tidende/2026-04-13-un-regulativ-13-h-eu-krav-til-bremser-i-personbiler-opdateret-i-2026), accessed 2026-12-26). For electromechanical/brake-by-wire storage, after eight full static actuations of at least 8.0 s with >= 5.0 s intervals and demand limited to **8.0 m/s²**, the ninth braking must still meet secondary braking performance ([R13-H amendment 6](https://unece.org/sites/default/files/2025-07/R013Hr4am6e.pdf), accessed 2026-12-26). ADS-equipped vehicles must transmit braking warnings and failure status to the ADS and support dedicated braking test activation ([WP.29 2026/8/Rev.1](https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-8-Rev.1e.pdf), accessed 2026-12-26).
- **UN R13 (M2/M3/N/O):** ABS defined as automatic slip control in the direction of wheel rotation; Annex 13 categories 1/2/3 and "full cycling" (repeated modulation preventing lock, not a single modulation); vehicle stability function covers directional control and roll-over control under Annex 21 for heavy vehicles ([UN R13 Annex 13 OJ L 257/127](https://eur-lex.europa.eu/LexUriServ/LexUriServ.do?uri=OJ%3AL%3A2010%3A257%3A0001%3A0196%3AEN%3APDF), accessed 2026-12-26; [UN R13 Rev.9](https://unece.org/sites/default/files/2024-03/R013r9e.pdf), accessed 2026-12-26; [UN R13 2026 consolidated text](https://eur-lex.europa.eu/eli/reg/2026/746/oj/eng/pdf), accessed 2026-12-26).
- **ISO 21448:2022 (SOTIF):** addresses hazards from functional insufficiencies (specification or performance) without E/E malfunction, activated by triggering conditions and reasonably foreseeable misuse; four-area scenario model and residual-risk argument ([ISO 21448:2022](https://www.iso.org/standard/77490.html?browse=tc), accessed 2026-12-26; [ANSI preview](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+21448-2022.pdf), accessed 2026-12-26; [SAE SOTIF paper](https://saemobilus.sae.org/downloads/articles/2024-01-2643/Full%20Text%20PDF), accessed 2026-12-26). Example: false-positive AEB braking in a curve with a non-road object is an internal functional insufficiency activated by a scenario triggering condition.
- **AUTOSAR CP/AP communication protection:** E2E protects safety-related data against communication-link faults using CRC + sequence counter + Data ID, invoked by the RTE via the E2E Transformer; Profile 5 uses CRC-16 polynomial 0x1021 and an 8-bit counter without transmitted length, Profile 4 uses CRC-32P4 with a 16-bit counter, 32-bit Data ID and transmitted length ([AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26; [AUTOSAR CP TR Methodology](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_Methodology.pdf), accessed 2026-12-26). SecOC adds a MAC and freshness value for authenticity and replay protection; E2E and SecOC are complementary ([AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26).
- **SAE fail-operational BbW evidence:** loss of braking is ASIL D, commonly argued against a random hardware failure target of **10 FIT** (10^-7/h); no mechanical backup in BbW necessitates fail-operational redundancy, dual controllers and redundant low-voltage grids ([SAE brake whitepaper](https://brx-content.fullsight.org/site/binaries/content/assets/sae-org/content/landing-page/brake-whitepaper/brake_whitepaper.pdf), accessed 2026-12-26; [SAE 2025-01-8804](https://saemobilus.sae.org/downloads/papers/2025-01-8804/Full%20Text%20PDF), accessed 2026-12-26; [SAE 2026-01-0811](https://saemobilus.sae.org/papers/architecting-safety-critical-systems-ai-enabled-software-defined-vehicles-a-compute-timing-isolation-framework-a-brake-system-case-study-2026-01-0811), accessed 2026-12-26; [SAE 2006-01-0923 actuator failure redistribution](https://www.sae.org/papers/control-brake-steer-wire-systems-brake-actuator-failure-2006-01-0923), accessed 2026-12-26).

---

## 2. Use-Case Catalogue (UC-CH-*)

| Use case ID | Use case | Primary actor | Trigger / preconditions | Main success path | Safety / ASIL | Owning canonical IDs | Traced requirements |
|---|---|---|---|---|---|---|---|
| `UC-CH-001` | Driver service braking with ABS modulation | Driver | IG_ON, `ARMED`, brake pedal demand > 0, slip threshold exceeded | `PED` dual demand → `ESC`/`EBCM` or `BBW` → `ABS` slip modulation → 6.43 m/s² Type-0 capability, full cycling on low- and high-adhesion surfaces | ASIL D *(illustrative)*; UN R13-H Annex 3/6 | `PED`, `ABS`, `ESC`, `EBCM`, `BBW`, `VDC` | `REQ-CH-FUN-001`, `REQ-CH-PERF-001`, `REQ-CH-SAF-001` |
| `UC-CH-002` | Yaw stabilisation and traction control on split-mu | Driver + road | Yaw-rate / desired-yaw deviation or drive-wheel slip | `VDC` computes stability envelope → `ESC` individual four-wheel braking → `TCS` torque truncation to `ECU-PT-VCU` → `EPS` counter-steer assist | ASIL D *(illustrative)*; UN R13-H Annex 9 Part A ESC | `VDC`, `ESC`, `TCS`, `EBCM`, `EPS` | `REQ-CH-FUN-002`, `REQ-CH-IF-003` |
| `UC-CH-003` | Hill start assist launch without rollback | Driver | Grade standstill, brake release to launch transition | `HSA` grade/standstill estimator holds brake pressure until drive torque exceeds hysteresis *(illustrative)*, then releases smoothly | ASIL D *(illustrative)* | `HSA`, `ESC`, `EBCM`, `EPS` | `REQ-CH-FUN-003`, `REQ-CH-PERF-003` |
| `UC-CH-004` | Brake-by-wire fail-operational switchover | Driver / ADS | Primary `BBW` supply, compute or E2E loss | `BBW` fail-silent → `VDC` arbitrates → `BBW-RED` on independent battery feed and CAN FD delivers secondary braking >= 2.44 m/s² | ASIL D `B(D) + B(D)` decomposition candidate pending DFA | `PED`, `BBW`, `BBW-RED`, `VDC` | `REQ-CH-SAF-002`, `REQ-CH-PERF-002` |
| `UC-CH-005` | Collision avoidance AEB and MRM gate | `ECU-CH-CA` / ADS | Imminent collision or ADS fail-operational event; ODD valid | `CA` predicts and requests decel/lateral path → `VDC` plausibility and authority gate → `BBW`/`ESC` + `EPS` execute; on insufficient confidence SOTIF fallback cancels intervention | ASIL D *(illustrative)*; ISO 21448; UN R152 | `CA`, `VDC`, `BBW`, `EPS`, `ESC` | `REQ-CH-FUN-004`, `REQ-CH-SAF-004`, `REQ-CH-SEC-002` |
| `UC-CH-006` | Crash detection, restraint firing and post-crash hold | Occupant / crash pulse | Longitudinal/side crash pulse + safing sensor confirmation | `CRASH` PSI5 satellites + `SRS` accelerometer classification → dual-inverted fire enable → squib/tensioner firing → post-crash brake hold and HV isolation request | ASIL D *(illustrative)*; dual-inverted enable | `SRS`, `CRASH`, `PED-PROT` | `REQ-CH-SAF-003`, `REQ-CH-DIA-004` |
| `UC-CH-007` | Electronic parking brake hold and release | Driver | Park request or standstill hold; EPB release interlock | `EPB` ASIL-D ZCU partition drives dual rear caliper motors, monitors clamp force, holds 20 % gradient; release gated by `PED`/drive torque | ASIL D *(illustrative)*; UN R13-H parking | `EPB`, `BBW`, `VDC` | `REQ-CH-FUN-005`, `REQ-CH-SAF-005` |
| `UC-CH-008` | Active steering, rear steering and camber authority | Driver / `VDC` | Speed-dependent lateral manoeuvre or stability demand | `EPS` assist + direct ADAS channel gate; `RWS` and `CAMB` bounded by `VDC` speed/angle envelope; passive-safe neutral on fault | ASIL D (`EPS`/`RWS`), ASIL B (`CAMB`) *(illustrative)* | `EPS`, `RWS`, `CAMB`, `VDC` | `REQ-CH-FUN-006`, `REQ-CH-IF-004` |
| `UC-CH-009` | Adaptive suspension, damping and roll control | Driver / road profile | Comfort/dynamics mode, body acceleration, roll rate | `CDC` skyhook/groundhook valve currents; `ASUS`/`SCM` ride-height and air supply; `ARS` anti-roll torque bounded by `VDC`; passive-safe on ZCU loss | ASIL B *(illustrative)* | `ASUS`, `SCM`, `CDC`, `ARS`, `VDC` | `REQ-CH-FUN-007`, `REQ-CH-ENV-004` |
| `UC-CH-010` | Tire pressure monitoring and wheel-ID relearn | Driver / workshop | Pressure below warning threshold or TPMS relearn trigger | `TPMS` RF receiver correlates wheel-ID, warns driver, feeds tire-radius correction to `ESC`/`VDC`; UDS `0x31` relearn in service session | ASIL B *(illustrative)* | `TPMS`, `ESC`, `VDC` | `REQ-CH-DIA-003`, `REQ-CH-IF-005` |
| `UC-CH-011` | Pedestrian protection and acoustic alert | Pedestrian / impact sensor | Pedestrian impact confidence above firing criteria or low-speed EV operation | `PED-PROT` safing-gated hood lift; `AVAS` acoustic output under UN R10 / local sound regulations; lockout outside safing conditions | ASIL D (pyro) / QM–ASIL A (AVAS) *(illustrative)* | `PED-PROT`, `CRASH`, `SRS` | `REQ-CH-SEC-004`, `REQ-CH-DIA-004` |
| `UC-CH-012` | Signed OTA, cyber incident response and diagnostics | Workshop / OTA backend / IDS | Campaign activation, UDS actuator test, SecOC/MACsec auth failure | `ECU-SY-OTA` / `ECU-SY-UCM` gate on safe state; authenticated `0x27`/`0x29`, `0x22`/`0x2E`/`0x31`/`0x19` over DoIP; reject unauthenticated brake/steer commands, A/B rollback | ASIL D safety preserved / SEC | All 22 `ECU-CH-*`, `ECU-SY-OTA`, `ECU-SY-SEC` | `REQ-CH-SEC-001`, `REQ-CH-SEC-003`, `REQ-CH-DIA-001`, `REQ-CH-VAR-001` |

---

## 3. Mandatory Requirement Types (8 Structured Tables, 41 Rows)

All requirement IDs below are canonical D2 level-chain records traced to `UC-CH-*` and the 22 `ECU-CH-*` IDs. Verification methods map to paired ATP/STP/ITP/UTP in §4.

### 3.1 Functional Requirements

| ID | Requirement statement | Acceptance criteria / verification | ASIL / Priority | Trace (UC / canonical ID) | Source |
|---|---|---|---|---|---|
| `REQ-CH-FUN-001` | The brake control chain shall convert pedal demand into graduated service braking with ABS full cycling and individual four-wheel torque capability. | Type-0 M1 service deceleration >= 6.43 m/s² at 100 km/h; ABS full cycling on ~0.3 and ~0.8 surfaces; ESC individual four-wheel brake torque; verified by ATP chassis dyno + track. | ASIL D / P0 | `UC-CH-001`; `ABS`, `ESC`, `EBCM`, `BBW`, `PED` | [UN R13-H Annex 3 / Annex 6 / Annex 9 Part A](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2015/R13hr3e_.pdf), accessed 2026-12-26 |
| `REQ-CH-FUN-002` | `VDC` shall coordinate yaw stability, drive-torque truncation and differential braking across `ESC`, `TCS`, `EPS`, `RWS` and `ECU-PT-VCU`. | Desired-yaw model residual drives intervention; directional and roll-over control demonstrated per UN R13 Annex 21 for heavy variants; HIL + STP. | ASIL D / P0 | `UC-CH-002`; `VDC`, `ESC`, `TCS`, `EPS`, `RWS` | [UN R13 Annex 13](https://eur-lex.europa.eu/LexUriServ/LexUriServ.do?uri=OJ%3AL%3A2010%3A257%3A0001%3A0196%3AEN%3APDF), accessed 2026-12-26 |
| `REQ-CH-FUN-003` | `HSA` shall hold service brake pressure at grade standstill until launch torque exceeds release hysteresis, then release without rollback *(illustrative hysteresis value pending calibration)*. | Zero rollback > 0.05 m *(illustrative)* on 20 % gradient; no drive/brake fighting; ATP grade test. | ASIL D / P1 | `UC-CH-003`; `HSA`, `ESC`, `EBCM` | [UN R13-H parking hold](https://www.lovguiden.dk/en/det-offentlige/eur-lex-eu-tidende/2026-04-13-un-regulativ-13-h-eu-krav-til-bremser-i-personbiler-opdateret-i-2026), accessed 2026-12-26 |
| `REQ-CH-FUN-004` | `ECU-CH-CA` shall request AEB/MRM braking and steering only through the `VDC` plausibility and authority gate, never directly to calipers. | Every `CA` command validated by `VDC`; ODD/confidence loss cancels intervention; SOTIF scenario campaign. | ASIL D / P0 | `UC-CH-005`; `CA`, `VDC`, `BBW`, `EPS` | [ISO 21448:2022](https://www.iso.org/standard/77490.html?browse=tc), accessed 2026-12-26 |
| `REQ-CH-FUN-005` | `EPB` shall apply, hold and release rear parking clamps under an ASIL-D hardware-isolated partition with independent hold supply. | Holds 20 % up/down gradient; release interlocked to driver command and drive torque; ATP parking + fault injection. | ASIL D / P0 | `UC-CH-007`; `EPB`, `BBW` | [UN R13-H 2026 text](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202600502), accessed 2026-12-26 |
| `REQ-CH-FUN-006` | `ASUS`, `SCM`, `CDC`, `ARS` and `CAMB` shall execute comfort/dynamics actuation strictly within the `VDC` stability envelope and fall passive-safe on loss of authority command. | Command clipping verified in ITP; ZCU heartbeat loss drives passive safe state; no unstable yaw contribution. | ASIL B / P1 | `UC-CH-008`, `UC-CH-009`; `ASUS`, `SCM`, `CDC`, `ARS`, `CAMB`, `VDC` | [D2 baseline](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md), accessed 2026-12-26 |

### 3.2 Performance / Timing Requirements

| ID | Requirement statement | Acceptance criteria / verification | ASIL / Priority | Trace (UC / canonical ID) | Source |
|---|---|---|---|---|---|
| `REQ-CH-PERF-001` | Brake response time from pedal actuation to prescribed performance on the most unfavourable axle shall be <= 0.6 s. | Worst-axle response measured on track/dyno at cold and hot brake condition; ATP. | ASIL D / P0 | `UC-CH-001`; `PED`, `BBW`, `ABS`, `ESC`, `EBCM` | [R13-H requirement summary](https://www.lovguiden.dk/en/det-offentlige/eur-lex-eu-tidende/2026-04-13-un-regulativ-13-h-eu-krav-til-bremser-i-personbiler-opdateret-i-2026), accessed 2026-12-26 |
| `REQ-CH-PERF-002` | Primary-to-backup `BBW` switchover shall complete within the brake FTTI budget of 20 ms *(illustrative)* including detection, arbitration and clamp build. | HIL fault injection on supply/E2E/compute; measure switchover and achieved deceleration; STP. | ASIL D / P0 | `UC-CH-004`; `PED`, `BBW`, `BBW-RED`, `VDC` | [SAE 2026-01-0811](https://saemobilus.sae.org/papers/architecting-safety-critical-systems-ai-enabled-software-defined-vehicles-a-compute-timing-isolation-framework-a-brake-system-case-study-2026-01-0811), accessed 2026-12-26 |
| `REQ-CH-PERF-003` | Deterministic chassis control cycles shall run at 2–5 ms for `VDC`/`ESC` and <= 10 ms for slip and pedal loops *(illustrative)* with bounded jitter and WCET. | Worst-case execution time and jitter measured on target silicon; ITP bus-load and scheduling proof. | ASIL D / P0 | `UC-CH-001`, `UC-CH-002`; all `SAFETY-ISLAND` IDs | [D2 baseline §15](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| `REQ-CH-PERF-004` | After eight full static brake actuations of 8.0 s with >= 5.0 s intervals and demand capped at 8.0 m/s², the ninth actuation shall deliver at least secondary braking performance. | Electrical-storage endurance test per R13-H; ATP bench + vehicle thermal soak. | ASIL D / P0 | `UC-CH-004`; `BBW`, `BBW-RED` | [R13-H amendment 6](https://unece.org/sites/default/files/2025-07/R013Hr4am6e.pdf), accessed 2026-12-26 |
| `REQ-CH-PERF-005` | Random hardware failure target for loss-of-braking safety goal shall be <= 10 FIT (10^-7/h) at item level *(public ASIL D benchmark, OEM HARA pending)*. | FMEDA, SPFM/LFM/PMHF and DFA review; hardware safety assessment gate. | ASIL D / P0 | `UC-CH-001`, `UC-CH-004`; `BBW`, `BBW-RED`, `ESC`, `VDC`, `EPS` | [SAE brake whitepaper](https://brx-content.fullsight.org/site/binaries/content/assets/sae-org/content/landing-page/brake-whitepaper/brake_whitepaper.pdf), accessed 2026-12-26 |

### 3.3 Safety Requirements (ISO 26262 ASIL / FTTI / Safe State)

| ID | Requirement statement | Acceptance criteria / verification | ASIL / Priority | Trace (UC / canonical ID) | Source |
|---|---|---|---|---|---|
| `REQ-CH-SAF-001` | Safety Goal SG-CH-01: prevent unintended loss of service braking; FTTI 20 ms *(illustrative)*; safe state = fail-silent primary and backup brake demand available, `SAFE_STOP` with EPB at standstill. | HARA, FTA/FMEDA and fault-injection campaign; ATP + STP. | ASIL D / P0 | `UC-CH-001`, `UC-CH-004`; `PED`, `BBW`, `BBW-RED`, `ABS`, `ESC`, `EBCM` | [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), accessed 2026-12-26 |
| `REQ-CH-SAF-002` | If ASIL decomposition `B(D) + B(D)` is claimed for `BBW` + `BBW-RED`, evidence of sufficient independence (separate supply, clock, CAN FD channel, actuator drive and DFA with no unmitigated common cause) shall be provided; otherwise both channels inherit ASIL D. | DFA report per Clause 7; independent eFuse and rail proof; safety review sign-off. | ASIL D / `B(D)+B(D)` *(conditional)* | `UC-CH-004`; `BBW`, `BBW-RED`, `VDC` | [ISO 26262-9 Clause 5 Table 1](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf), accessed 2026-12-26 |
| `REQ-CH-SAF-003` | Pyrotechnic firing loops (`SRS`, `PED-PROT`) shall require crash/impact plausibility plus an independent safing sensor and dual-inverted enable storage; single-bit upsets shall not enable firing. | Fault injection into enable flags, squib resistance and capacitor charge; UTP + STP safing tests. | ASIL D / P0 | `UC-CH-006`, `UC-CH-011`; `SRS`, `CRASH`, `PED-PROT` | [D2 baseline §10](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| `REQ-CH-SAF-004` | `ECU-CH-CA` SOTIF trigger conditions (low-confidence perception, split-mu, false-positive obstacle in a curve) shall cause ODD restriction or cancellation of AEB/MRM without removing driver braking. | Scenario catalogue, triggering-condition analysis and residual-risk argument per ISO 21448. | ASIL D / SOTIF / P0 | `UC-CH-005`; `CA`, `VDC`, `BBW`, `EPS` | [ISO 21448:2022](https://www.iso.org/standard/77490.html?browse=tc), accessed 2026-12-26 |
| `REQ-CH-SAF-005` | ZCU-hosted ASIL-D functions `EPB` and `PED-PROT` shall reside in a hardware-isolated partition with freedom from interference from QM zonal tasks; ZCU loss shall not affect `SAFETY-ISLAND` braking or steering. | FFI / memory-protection / eFuse independence evidence; ZCU loss fault injection in STP. | ASIL D / P0 | `UC-CH-007`, `UC-CH-011`; `EPB`, `PED-PROT`, `ZCU-RL`, `ZCU-FL` | [SAE 2026-01-0811](https://saemobilus.sae.org/papers/architecting-safety-critical-systems-ai-enabled-software-defined-vehicles-a-compute-timing-isolation-framework-a-brake-system-case-study-2026-01-0811), accessed 2026-12-26 |

### 3.4 Security Requirements (ISO/SAE 21434 / UN R155 / SecOC / MACsec / TLS)

| ID | Requirement statement | Acceptance criteria / verification | ASIL / Priority | Trace (UC / canonical ID) | Source |
|---|---|---|---|---|---|
| `REQ-CH-SEC-001` | Secure boot with hardware root of trust and signed A/B rollback-protected images shall be enforced on all D2 safety-island and ZCU safety-partition hosts. | Signature verification and anti-rollback counter test; negative test with tampered image; STP. | ASIL D / SEC / P0 | `UC-CH-012`; all 22 `ECU-CH-*` | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 |
| `REQ-CH-SEC-002` | Safety-critical brake, steer and `CA` command PDUs shall carry SecOC MAC + freshness value at gateway/direct-channel boundaries, in addition to E2E CRC/counter. | Replay and forged-command injection rejected with security DTC; driver braking preserved; STP. | ASIL D / SEC / P0 | `UC-CH-005`, `UC-CH-012`; `CA`, `VDC`, `BBW`, `EPS` | [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26 |
| `REQ-CH-SEC-003` | Ethernet safety-status and diagnostic traffic shall be authenticated by MACsec; OTA activation shall be blocked while `ABS_ACTIVE`, `ESC_ACTIVE`, `BBW_DEGRADED`, `MRM` or `CRASH_RESTRAINT` is active *(assumption)*. | Campaign gate test and IDS log correlation with `ECU-SY-SEC`; STP. | SEC / P1 | `UC-CH-012`; all 22 `ECU-CH-*`, `ECU-SY-OTA` | [UN R155/R156](https://unece.org/transport/vehicle-regulations), accessed 2026-12-26 |
| `REQ-CH-SEC-004` | Actuator, calibration and pyrotechnic diagnostics shall require UDS `0x27`/`0x29` authentication and workshop safing interlock before any routine enabling firing or clamp motion *(assumption)*. | Negative-response `0x33`/`0x34` on unauthenticated `0x31`/`0x2E`; ITP. | ASIL D / SEC / P0 | `UC-CH-011`, `UC-CH-012`; `SRS`, `PED-PROT`, `BBW`, `EPB` | [AUTOSAR CP SWS E2ELibrary](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), accessed 2026-12-26 |
| `REQ-CH-SEC-005` | TARA for D2 shall cover key rotation, freshness-value resynchronisation and CAN FD bus-off / flooding denial of service without losing fail-operational braking. | TARA report + denial-of-service fault injection; STP security gate. | SEC / P1 | `UC-CH-012`; `VDC`, `BBW`, `BBW-RED`, `EPS`, `CA` | [ISO/SAE 21434](https://www.iso.org/standard/70918.html), accessed 2026-12-26 |

### 3.5 Diagnostics Requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Requirement statement | Acceptance criteria / verification | ASIL / Priority | Trace (UC / canonical ID) | Source |
|---|---|---|---|---|---|
| `REQ-CH-DIA-001` | Every D2 ECU shall implement UDS ISO 14229-1 services `0x10`, `0x19`, `0x22`, `0x27`, `0x28`, `0x29`, `0x2E`, `0x31` over CAN FD and DoIP ISO 13400 via `ECU-NW-DIAG`/`ECU-SY-DCM`. | Conformance test of session transition, NRC handling, DID/RID allow-list; ITP. | ASIL B / P1 | `UC-CH-012`; all 22 `ECU-CH-*` | [AUTOSAR standards](https://www.autosar.org/standards/), accessed 2026-12-26 |
| `REQ-CH-DIA-002` | Wheel-speed, pedal-plausibility, pump/accumulator, BbW channel, steering-angle, rear-actuator, suspension-valve, TPMS, SRS squib and lost-communication DTC families shall latch with freeze-frame and debounce *(illustrative DTC families C0035–C0048, C0040–C0042, C1095, C1A00/C1A01, C0460, C1B00, C1C00, C0750–C0765, B0001–B0050, U0121, U0293)*. | Fault injection matrix per DTC; verify freeze frame, warning lamp and healing; STP. | ASIL B–D / P1 | `UC-CH-001`..`UC-CH-011`; all 22 | [D2 baseline §11](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| `REQ-CH-DIA-003` | `0x31` RoutineControl shall cover hydraulic valve self-test, EPS angle learn, TPMS wheel-ID relearn, CDC valve characterisation and SRS capacitor test only under safing and standstill interlocks. | Routine aborts if vehicle speed > 0 or safing not verified; ITP. | ASIL B / P1 | `UC-CH-010`, `UC-CH-012`; `EPS`, `TPMS`, `CDC`, `SRS`, `ABS` | [D2 baseline §11](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| `REQ-CH-DIA-004` | Crash and restraint events shall write tamper-evident pre-crash snapshots to `ECU-SY-EDR` and disable pyro diagnostic routines until an authenticated service reset. | EDR retrieval test and pyro lockout verification; STP. | ASIL D / P0 | `UC-CH-006`, `UC-CH-011`; `SRS`, `CRASH`, `PED-PROT` | [D2 baseline §15](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| `REQ-CH-DIA-005` | OTA/DTC state shall report RXSWIN and part-number DID so `ECU-SY-VHM` and `ECU-SY-UCM` can gate campaigns on certified brake/steer software versions. | DID readback matching signed manifest; ITP. | ASIL B / P2 | `UC-CH-012`; all 22 | [UN R156](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), accessed 2026-12-26 |

### 3.6 Configuration / Variant Requirements (VAR-CEV-001, VAR-PSUV-001, VAR-CVAN-001)

| ID | Requirement statement | Acceptance criteria / verification | ASIL / Priority | Trace (UC / canonical ID) | Source |
|---|---|---|---|---|---|
| `REQ-CH-VAR-001` | Variant `VAR-CEV-001` (BEV) shall enable `PED` + `BBW` + `BBW-RED` fail-operational braking, regen-to-friction blend with `ECU-PT-VCU` and `AVAS`; ABS/ESC/TCS/HSA may merge into `EBCM`. | Variant matrix build and HIL regen-blend test; STP. | ASIL D / P0 | `UC-CH-001`, `UC-CH-004`; `PED`, `BBW`, `BBW-RED`, `EBCM` | [D2 baseline §1](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| `REQ-CH-VAR-002` | Variant `VAR-PSUV-001` (premium SDV/ADS) shall enable `CA` on `HPC-ADAS`, direct ASIL-D channel to `EPS`/`BBW`, `RWS`/`CAMB`, `ASUS`/`SCM`/`CDC` and SOTIF ODD supervision. | ADS-enabled feature gating and SOTIF scenario validation; STP. | ASIL D / P0 | `UC-CH-005`, `UC-CH-008`, `UC-CH-009`; `CA`, `VDC`, `RWS`, `CAMB` | [ISO 21448:2022](https://www.iso.org/standard/77490.html?browse=tc), accessed 2026-12-26 |
| `REQ-CH-VAR-003` | Variant `VAR-CVAN-001` (commercial van / heavy derivative) shall select UN R13 ABS categories and Annex 21 directional + roll-over stability control with `EBCM`-merged hydraulic modulator *(assumption)*. | UN R13 Annex 13/21 type-approval test plan; ATP. | ASIL D / P1 | `UC-CH-001`, `UC-CH-002`; `ABS`, `ESC`, `EBCM`, `VDC` | [UN R13 Rev.9](https://unece.org/sites/default/files/2024-03/R013r9e.pdf), accessed 2026-12-26 |
| `REQ-CH-VAR-004` | Variant coding shall be signature-protected and stored in a single source of truth so a packaging merge (`ABS`+`ESC`+`TCS`+`HSA` → `EBCM`) never drops a safety goal or DTC path. | Configuration diff against 22-ID traceability matrix; ITP. | ASIL D / P1 | all UCs; all 22 `ECU-CH-*` | [D2 baseline §2](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| `REQ-CH-VAR-005` | Regional variants shall configure TPMS RF band, AVAS sound profile and ESC disable policy per type approval *(assumption)* without altering the ASIL-D braking core. | Variant regression suite per market; STP. | ASIL B / P2 | `UC-CH-010`, `UC-CH-011`; `TPMS`, `PED-PROT` | [D2 baseline §14](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md), accessed 2026-12-26 |

### 3.7 Interface Requirements (Signals, Services, Units, Byte Order, E2E)

| ID | Requirement statement | Acceptance criteria / verification | ASIL / Priority | Trace (UC / canonical ID) | Source |
|---|---|---|---|---|---|
| `REQ-CH-IF-001` | Safety-relevant CAN FD chassis PDUs shall use AUTOSAR E2E Profile 5 (CRC-16 poly 0x1021, 8-bit counter) or Profile 4 (CRC-32P4, 16-bit counter, length) with explicit Data ID, big-endian signal byte order and SI units. | E2E checker verdicts `E2E_E_OK` / `E2E_E_OK_SOME_LOST` only accepted; corrupted, repeated and reordered PDUs rejected; ITP. | ASIL D / P0 | `UC-CH-001`, `UC-CH-004`; `PED`, `BBW`, `BBW-RED`, `ESC`, `VDC` | [AUTOSAR FO PRS E2E R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), accessed 2026-12-26 |
| `REQ-CH-IF-002` | `PED` dual travel/force channels shall publish `CH_PED_Demand_a` (m/s²) and `CH_PED_Demand_b` (m/s²) with independent E2E Data IDs; divergence > 10 % for > 30 ms *(illustrative)* shall inhibit electronic demand. | Dual-channel fault injection; ITP + STP. | ASIL D / P0 | `UC-CH-001`, `UC-CH-004`; `PED`, `BBW`, `ESC` | [D2 baseline §15](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| `REQ-CH-IF-003` | `VDC` ↔ `ECU-PT-VCU`/`EAXLE` interface shall carry `CH_VDC_TorqueLimit` (Nm), regen availability and friction-blend request at 2–5 ms *(illustrative)* with E2E; regen loss defaults to full friction braking. | Signal timeout and zero-regen HIL test; ITP. | ASIL D / P0 | `UC-CH-002`; `VDC`, `ESC`, `BBW` | [D2 baseline §15](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| `REQ-CH-IF-004` | `CA` → `VDC`/`BBW`/`EPS` direct safety channel shall carry `CA_AEB_DecelReq` (m/s²) and `CA_MRM_SteerReq` (deg) with E2E + SecOC; heartbeat loss > 100 ms *(illustrative)* cancels ADAS intervention. | Direct-channel fault injection and replay rejection; ITP. | ASIL D / P0 | `UC-CH-005`; `CA`, `VDC`, `BBW`, `EPS` | [AUTOSAR FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), accessed 2026-12-26 |
| `REQ-CH-IF-005` | Non-safety zonal I/O shall use LIN / CAN FD with explicit physical units, timeout supervision and passive-safe defaults; `TPMS` RF wheel-ID registry shall be exposed via a service/DID to `ESC`/`VDC`. | Bus timeout and stale-wheel-ID tests; ITP. | ASIL B / P2 | `UC-CH-009`, `UC-CH-010`; `ASUS`, `SCM`, `CDC`, `ARS`, `CAMB`, `TPMS` | [AUTOSAR standards](https://www.autosar.org/standards/), accessed 2026-12-26 |

### 3.8 Environmental / EMC / Thermal / Power Requirements

| ID | Requirement statement | Acceptance criteria / verification | ASIL / Priority | Trace (UC / canonical ID) | Source |
|---|---|---|---|---|---|
| `REQ-CH-ENV-001` | D2 ECUs shall satisfy UN R10 EMC immunity/emissions so radiated or conducted disturbances cannot cause unintended brake, steer or pyro actuation. | EMC chamber test with live actuator monitoring; STP/ATP. | ASIL D / P0 | all UCs; all 22 `ECU-CH-*` | [UNECE vehicle regulations](https://unece.org/transport/vehicle-regulations), accessed 2026-12-26 |
| `REQ-CH-ENV-002` | Safety-island electronics shall survive ISO 16750 / LV 124 load dump, cold-crank dip to 6 V *(illustrative)* and jump-start while `SRS` capacitor and `BBW-RED` independent feed keep critical functions available. | Supply dip and load-dump bench test; verify no unintended reset of `BBW`/`EPS`/`VDC`; HWE test. | ASIL D / P0 | `UC-CH-004`, `UC-CH-006`; `BBW`, `BBW-RED`, `SRS`, `EPS`, `VDC` | [D2 baseline §12](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| `REQ-CH-ENV-003` | One eFuse trip shall never remove both `BBW` and `BBW-RED`; `PWR-LV-CRITICAL` feeds shall be independent of comfort/suspension shedding *(assumption)*. | Single-point eFuse fault injection matrix; STP. | ASIL D / P0 | `UC-CH-004`; `BBW`, `BBW-RED`, `ECU-EN-EFUSE` | [D2 baseline §15](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| `REQ-CH-ENV-004` | Thermal derating of `BBW` clamp actuators, `EPS`/`RWS` assist motors and `CAMB` shall prioritise braking and steering over suspension comfort and never delay the ASIL-D safety path *(assumption)*. | Thermal soak and derate priority test; HWE + STP. | ASIL D / P1 | `UC-CH-008`, `UC-CH-009`; `BBW`, `EPS`, `RWS`, `CAMB`, `CDC` | [D2 baseline §13](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md), accessed 2026-12-26 |
| `REQ-CH-ENV-005` | Quiescent current, storage and operating temperature ranges shall meet LV 124 / ISO 16750 qualification *(exact limits illustrative pending OEM specification)* so `SRS`, `EPB` and `TPMS` remain alive in `OFF` mode. | Quiescent-current measurement across temperature/humidity profile; HWE qualification. | ASIL B–D / P2 | `UC-CH-006`, `UC-CH-007`, `UC-CH-010`; `SRS`, `EPB`, `TPMS` | [D2 baseline §8](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md), accessed 2026-12-26 |

## 4. V-Model Level Chain and Paired Test Plans

### 4.1 Level-to-artifact and paired ATP / STP / ITP / UTP mapping

| Level | ASPICE 4.1 / ISO 26262 work product | Spec Kit + v-model artifact | Paired development / test ID | Test objective and pass gate | Status |
|---|---|---|---|---|---|
| DOM | SYS.1 extraction context; stakeholder requirements | `FEAT-CH-VMODEL-D2/spec.md` | `REQ-CH-DOM-001` ↔ `ATP-CH-DOM-001` | Vehicle-level regulatory and OEM intent (UN R13/R13-H, ISO 21448); acceptance on track | **Status**: Approved *(target)* |
| SYS.1 | SYS.1 Extract System Requirements; HARA + Safety Goals | `v-model/requirements.md`, `v-model/hazard-analysis.md` | `REQ-CH-SYS1-001` ↔ `ATP-CH-SYS1-001` | Safety Goal SG-CH-01 and use-case acceptance per `UC-CH-*` | **Status**: Approved *(target)* |
| SYS.2 | SYS.2 Analyze / SYS.3 Allocate; TSR, FTTI, safe state | `v-model/system-design.md`, `plan.md` | `SYS-CH-001` ↔ `STP-CH-SYS2-001` | System allocation to 22 IDs, FTTI, redundancy and FFI; fault injection | **Status**: Approved *(target)* |
| `HWE` | HWE.1–HWE.3; hardware safety mechanisms | `plan.md` hardware annex | `SYS-CH-HWE-001` ↔ `STP-CH-HWE-001` | E2E/H-bridge/current-sense/independent rail and UN R10/LV 124 proof | **Status**: Approved *(target)* |
| SWE.1 | SWE.1 Specify Software Requirements; SSR | `v-model/requirements.md` | `REQ-CH-SWE1-001` ↔ `ITP-CH-SWE1-001` | SSR, plausibility, E2E checks, diagnostic behaviour | **Status**: Approved *(target)* |
| SWE.2 | SWE.2 Design Software Architecture; SWC/RTE/VFB | `v-model/architecture-design.md` | `ARCH-CH-001` ↔ `ITP-CH-SWE2-001` | SWC partitioning, AUTOSAR layers, scheduling and port interfaces | **Status**: Approved *(target)* |
| SWE.3 | SWE.3 Detail Software Design (repo convention) | `v-model/module-design.md`, `tasks.md` | `MOD-CH-001` ↔ `UTP-CH-SWE3-001` | Runnables, state machines, debounce, dual-inverted safety storage | **Status**: Approved *(target)* |
| SWE.4 | SWE.3 construction + SWE.4 Verify Software Units | `v-model/module-design.md` code annex | `MOD-CH-CODE-001` ↔ `UTP-CH-SWE4-001` | MISRA C:2025 / CERT C, static allocation, guarded actuation | **Status**: Approved *(target)* |

**Pairing rule.** Every `REQ-*` has an `ATP-*` acceptance criterion at SYS.1; every `SYS-*` and `HAZ-*` has an `STP-*` system/fault-injection test; every `ARCH-*` has an `ITP-*` integration test on target buses; every `MOD-*` has a `UTP-*` unit test with branch/MC/DC coverage for ASIL D *(coverage target illustrative)*. The `Implements`-directive guard prohibits an `ATP`/`STP`/`ITP`/`UTP` from claiming implementation of a requirement without an `Implements` trace back to its paired requirement ID.

### 4.2 Mandatory level chains with paired test plans

### Functional / Algorithmic Chain

| Level | ID | Requirement / design statement | Paired test | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| SYS.1 | `SYS1-CH-FUN-001` | Vehicle braking, stability, steering and restraint intent across ICE/HEV/BEV/SDV variants | `ATP-CH-FUN-001` | `UC-CH-001`..`UC-CH-011`; `REQ-CH-FUN-001` | Track braking, ESC and launch acceptance |
| SYS.1 | `SYS1-CH-FUN-001A` | Vehicle-level regen-to-friction blend and pedal-feel continuity with `ECU-PT-VCU` | `ATP-CH-FUN-001A` | `UC-CH-002`, `UC-CH-004`; `REQ-CH-IF-003` | HIL regen cut-out and pedal-feel trace |
| SYS.2 | `SYS2-CH-FUN-002` | Allocate slip/yaw/pedal/force loops to `VDC`, `ESC`, `ABS`, `PED`, `BBW`, `BBW-RED`, `EPS` with 2–10 ms cycles *(illustrative)* | `STP-CH-FUN-002` | `ECU-CH-VDC`, `ECU-CH-ESC`, `ECU-CH-BBW` | HIL closed-loop dynamics and timing proof |
| SWE.1 | `SWE1-CH-FUN-003` | SSR: dual pedal plausibility, desired-yaw model, slip estimator, E2E verdict gating, torque truncation | `ITP-CH-FUN-003` | `REQ-CH-SAF-001`, `REQ-CH-IF-002` | Integration test of SSR on target RTE |
| SWE.2 | `SWE2-CH-FUN-004` | SWC partitioning and RTE/VFB ports for `SWC-CH-VDC-*`, `SWC-CH-BBW-*`, `SWC-CH-ESC-*` | `ITP-CH-FUN-004` | `ECU-CH-VDC`, `ECU-CH-BBW` | RTE integration and scheduling trace |
| SWE.3 | `SWE3-CH-FUN-005` | Runnable design: slip debounce, desired-yaw filter, clamp-force PI law, switchover state machine | `UTP-CH-FUN-005` | `REQ-CH-PERF-002`, `REQ-CH-FUN-002` | Unit test with injected sensor faults |
| SWE.4 | `SWE4-CH-FUN-006` | Static C implementation with bounded loops, const calibration tables and guarded actuation | `UTP-CH-FUN-006` | `REQ-CH-SAF-001`, `MOD-CH-CODE-001` | Static analysis MISRA C:2025 + unit test |

### Safety Chain (ISO 26262)

| Level | ID | Safety requirement / mechanism | ASIL / FTTI | Paired test | Trace to existing ID | Verification |
|---|---|---|---|---|---|---|
| SYS.1 | `SYS1-CH-SAF-001` | SG-CH-01 prevent loss of service braking; SG-CH-02 prevent unintended deceleration/steering; SG-CH-03 prevent unintended pyro firing | ASIL D / 20 ms *(illustrative)* | `ATP-CH-SAF-001` | `REQ-CH-SAF-001`..`003`; `UC-CH-001`, `004`, `006` | HARA review and acceptance fault campaign |
| SYS.1 | `SYS1-CH-SAF-001A` | SG-CH-04 prevent loss of lateral stability authority and unintended ADAS MRM | ASIL D / 20 ms *(illustrative)* | `ATP-CH-SAF-001A` | `REQ-CH-SAF-004`; `UC-CH-005`, `UC-CH-008` | SOTIF scenario campaign and acceptance review |
| SYS.2 | `SYS2-CH-SAF-002` | TSR: independent `BBW-RED` supply/clock/bus, E2E + SecOC gates, `VDC` plausibility, FFI for ZCU safety partitions | ASIL D / 20 ms *(illustrative)* | `STP-CH-SAF-002` | `REQ-CH-SAF-002`, `REQ-CH-SAF-005` | DFA, FMEDA and STP fault injection |
| SWE.1 | `SWE1-CH-SAF-003` | SSR: E2E CRC/counter/timeout checks, dual-sensor divergence monitor, safing interlock, Dem reporting | ASIL D / 10 ms *(illustrative)* | `ITP-CH-SAF-003` | `REQ-CH-IF-001`, `REQ-CH-SAF-003` | Integration fault injection on RTE ports |
| SWE.3 | `SWE3-CH-SAF-004` | Module safety mechanism: dual-inverted enable flags, watchdog supervision, clamp-force plausibility, fail-silent output | ASIL D / 10 ms *(illustrative)* | `UTP-CH-SAF-004` | `REQ-CH-SAF-003`, `ECU-CH-SRS`, `ECU-CH-BBW` | Unit-level bit-flip and boundary tests |
| SWE.4 | `SWE4-CH-SAF-005` | Code-level safety guard: inverted storage reads, CRC check before actuation, no dynamic allocation, explicit init | ASIL D / — | `UTP-CH-SAF-005` | `MOD-CH-CODE-001`; `REQ-CH-SAF-001` | Static analysis and MC/DC unit coverage |

### Non-Functional / Interface Chain

| Level | ID | Timing / interface / resource requirement | Paired test | Trace to existing ID | Verification |
|---|---|---|---|---|---|
| SYS.1 | `SYS1-CH-NFR-001` | Response time <= 0.6 s worst axle; secondary braking >= 2.44 m/s²; parking hold 20 % gradient | `ATP-CH-NFR-001` | `REQ-CH-PERF-001`, `REQ-CH-FUN-005` | Regulatory ATP on vehicle |
| SYS.1 | `SYS1-CH-NFR-001A` | UN R10 EMC, LV 124 / ISO 16750 supply and thermal envelope without loss of safety path | `ATP-CH-NFR-001A` | `REQ-CH-ENV-001`..`005` | EMC chamber and supply qualification |
| SYS.2 | `SYS2-CH-IF-002` | CAN FD E2E P05/P04 on chassis PDUs; SecOC at boundaries; LIN/RF passive-safe zonal I/O | `STP-CH-IF-002` | `REQ-CH-IF-001`..`005` | Network integration and bus-load test |
| SWE.1 | `SWE1-CH-NFR-003` | WCET, stack/RAM/ROM budget and diagnostic debounce timers *(illustrative budget pending target build)* | `ITP-CH-NFR-003` | `REQ-CH-PERF-003`, `REQ-CH-DIA-002` | Timing trace and resource report |
| SWE.3 | `SWE3-CH-IF-004` | E2E check state machine, signal byte order, SI unit conversion, timeout counters | `UTP-CH-IF-004` | `REQ-CH-IF-001` | Unit test with corrupted/reordered PDUs |
| SWE.4 | `SWE4-CH-NFR-005` | Bounded CRC/counter loops, fixed-size buffers, no heap, deterministic scheduling hook | `UTP-CH-NFR-005` | `REQ-CH-PERF-003` | Static analysis and WCET measurement |

### Hardware and Domain Chain

| Level | ID | Statement | Paired test | Trace | Verification |
|---|---|---|---|---|---|
| DOM | `DOM-CH-001` | UN R13/R13-H, ISO 26262, ISO 21448 and UN R155/R156 constraints on D2 domain | `ATP-CH-DOM-001` | `UC-CH-001`..`012`; `REQ-CH-ENV-001` | Regulatory compliance matrix |
| DOM | `DOM-CH-001A` | Cross-domain handoffs to powertrain, zonal I/O, ADAS and D8 lifecycle services | `ATP-CH-DOM-001A` | `REQ-CH-VAR-001`..`005`; `UC-CH-012` | Cross-domain interface review |
| SYS.1 | `SYS1-CH-HW-002` | Safety-island topology: dedicated ASIL-D edge electronics, independent 12 V supply and hard-wired sensor/actuator paths | `ATP-CH-HW-002` | `REQ-CH-SAF-005`, `REQ-CH-ENV-003` | Architecture acceptance review |
| SYS.2 | `SYS2-CH-HW-003` | Allocate eFuse feeds, dual-core lockstep MCUs, H-bridge/inverter drivers and PSI5 bus to D2 IDs | `STP-CH-HW-003` | `ECU-CH-BBW`, `ECU-CH-SRS`, `ECU-CH-EPS` | Hardware fault injection on HIL bench |
| HWE.1 | `HWE1-CH-004` | Sensor interfaces: wheel-speed inductive/Hall, dual pedal channels, IMU, dual steering torque/angle, PSI5 satellites | `STP-CH-HWE1-004` | `REQ-CH-IF-002`, `REQ-CH-ENV-002` | Pin-level and sensor open/short tests |
| HWE.2 | `HWE2-CH-005` | Actuator drives: hydraulic modulator valves/pump, EMB H-bridges, EPS/RWS PMSM inverter, squib drivers with safing | `STP-CH-HWE2-005` | `REQ-CH-FUN-001`, `REQ-CH-SAF-003` | Current/force feedback and thermal test |
| HWE.3 | `HWE3-CH-006` | Hardware safety mechanisms: lockstep, voltage/clock monitor, watchdog, independent rail, UN R10 EMC hardening | `STP-CH-HWE3-006` | `REQ-CH-ENV-001`..`004` | FMEDA, EMC and load-dump qualification |

## Requirement Groups Overview (decomposition standard §2)

## Domain Requirements (DOM)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `DOM-CH-001` | DOM | D2 braking, steering and restraint functions remain on deterministic safety-island electronics with independent supply and clock | Shortest vehicle FTTI requires no HPC/ZCU dependency in the closed loop *(illustrative)* | ASIL D / P0 | `REQ-CH-SAF-001`; `ECU-CH-BBW`, `ECU-CH-VDC`, `ECU-CH-EPS` | Architecture inspection + STP fault injection | `UC-CH-001`, `UC-CH-004` |
| `DOM-CH-002` | DOM | Vehicle-level braking performance shall satisfy UN R13-H (M1) or UN R13 (M2/M3/N/O) according to variant | Regional type approval | ASIL D / P0 | `REQ-CH-FUN-001`; `VAR-CEV-001`, `VAR-CVAN-001` | ATP regulatory test | `UC-CH-001`, `UC-CH-002` |
| `DOM-CH-003` | DOM | ADS-collision avoidance shall respect ISO 21448 ODD and triggering-condition limits | Functional insufficiencies exist without E/E faults | ASIL D / SOTIF / P0 | `REQ-CH-SAF-004`; `ECU-CH-CA` | Scenario validation and residual-risk review | `UC-CH-005` |

## Functional and Algorithmic Requirements (FR / ALG)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `ALG-CH-001` | SWE.1 / SWE.3 | ABS slip estimator with wheel deceleration threshold and pressure hold/release/reapply modulation (full cycling) | UN R13 Annex 13 full cycling definition | ASIL D / P0 | `REQ-CH-FUN-001`; `ECU-CH-ABS`, `ECU-CH-EBCM` | HIL slip cycle test + UTP | `UC-CH-001` |
| `ALG-CH-002` | SWE.1 / SWE.3 | Desired-yaw reference model with yaw-rate, lateral-acceleration and steering-angle plausibility | ESC individual four-wheel brake authority | ASIL D / P0 | `REQ-CH-FUN-002`; `ECU-CH-ESC`, `ECU-CH-VDC` | HIL split-mu and sine-with-dwell | `UC-CH-002` |
| `ALG-CH-003` | SWE.1 / SWE.3 | Pedal dual-channel plausibility and BbW primary/backup arbitration hysteresis *(illustrative 10 % / 30 ms)* | Prevents stuck-pedal or single-channel fault | ASIL D / P0 | `REQ-CH-IF-002`; `ECU-CH-PED`, `ECU-CH-BBW` | Fault-injection UTP + STP | `UC-CH-004` |

## Non-Functional Requirements (NFR)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `NFR-CH-001` | SYS.1 / SWE.1 | Brake response <= 0.6 s worst axle; nine-actuation storage endurance after eight full actuations | UN R13-H Annex 3 and electrical-storage amendment | ASIL D / P0 | `REQ-CH-PERF-001`, `REQ-CH-PERF-004`; `ECU-CH-BBW` | ATP dyno/track + bench endurance | `UC-CH-001`, `UC-CH-004` |
| `NFR-CH-002` | SWE.1 / SWE.3 | Chassis loop WCET and bus load budgeted with 30 % headroom *(illustrative)* | Bounded jitter under thermal and bus stress | ASIL D / P1 | `REQ-CH-PERF-003`; `ECU-CH-VDC`, `ECU-CH-ESC` | Timing trace + ITP bus-load test | `UC-CH-001`, `UC-CH-002` |
| `NFR-CH-003` | HWE / SWE.4 | Quiescent current and LV 124 / ISO 16750 temperature survival *(exact limits illustrative)* | Park-hold and crash monitoring in OFF mode | ASIL B–D / P2 | `REQ-CH-ENV-005`; `ECU-CH-EPB`, `ECU-CH-SRS` | HWE qualification test | `UC-CH-006`, `UC-CH-007` |

## Interface Requirements (IF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `IF-CH-001` | SYS.2 / SWE.1 | Chassis CAN FD safety PDUs use AUTOSAR E2E P05/P04 with CRC, counter and Data ID; SI units and big-endian byte order | Detects corruption, loss, repetition and reordering over the communication link | ASIL D / P0 | `REQ-CH-IF-001`; `ECU-CH-PED`, `ECU-CH-BBW`, `ECU-CH-VDC` | ITP E2E verdict matrix | `UC-CH-001`, `UC-CH-004` |
| `IF-CH-002` | SYS.2 / SWE.2 | `CA` → `VDC`/`BBW`/`EPS` direct safety channel protected by E2E + SecOC; > 100 ms *(illustrative)* heartbeat loss cancels ADAS | Prevents forged or stale motion commands | ASIL D / P0 | `REQ-CH-IF-004`; `ECU-CH-CA` | ITP replay and timeout test | `UC-CH-005` |
| `IF-CH-003` | HWE / SWE.1 | PSI5 satellite crash bus and LIN zonal actuator buses supervise timeouts and fall passive-safe | Deterministic local I/O without ZCU dependency | ASIL D / B / P1 | `REQ-CH-IF-005`; `ECU-CH-CRASH`, `ECU-CH-CDC` | Bench fault injection | `UC-CH-006`, `UC-CH-009` |

## Safety Requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SF-CH-001` | SYS.1 / SYS.2 | SG-CH-01 with TSR FTTI 20 ms *(illustrative)*, independent backup braking path and safe state `SAFE_STOP` | Prevents loss of braking | ASIL D / P0 | `REQ-CH-SAF-001`; `ECU-CH-BBW`, `ECU-CH-BBW-RED` | HARA/FTA/FMEDA + STP | `UC-CH-001`, `UC-CH-004` |
| `SF-CH-002` | SYS.2 / SWE.1 | Conditional `B(D) + B(D)` decomposition only with DFA-proven independence; otherwise ASIL D inherited | ISO 26262-9 Table 1 and Clause 7 | ASIL D / P0 | `REQ-CH-SAF-002`; `ECU-CH-BBW`, `ECU-CH-BBW-RED` | DFA and safety assessment | `UC-CH-004` |
| `SF-CH-003` | SWE.3 / SWE.4 | Dual-inverted pyro enable storage and safing sensor gate | Prevents unintended airbag or hood deployment | ASIL D / P0 | `REQ-CH-SAF-003`; `ECU-CH-SRS`, `ECU-CH-PED-PROT` | Bit-flip UTP + STP | `UC-CH-006`, `UC-CH-011` |
| `SF-CH-004` | SYS.1 | ISO 21448 ODD restriction and triggering-condition handling for false-positive AEB | SOTIF hazard without E/E fault | ASIL D / SOTIF / P0 | `REQ-CH-SAF-004`; `ECU-CH-CA` | Scenario campaign | `UC-CH-005` |

## Hardware Requirements (HWE)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `HWE-CH-001` | HWE.1 | Dual-core lockstep safety MCU with hardware safety monitor, independent clock and HSM on safety-island IDs | Random hardware fault detection | ASIL D / P0 | `REQ-CH-PERF-005`; `ECU-CH-BBW`, `ECU-CH-ESC`, `ECU-CH-VDC`, `ECU-CH-EPS` | FMEDA + fault injection | `UC-CH-001`, `UC-CH-004` |
| `HWE-CH-002` | HWE.2 | Dual rear EPB H-bridges with clamp-load/current feedback on hardware-isolated `ZCU-RL` partition | Parking hold under single motor fault | ASIL D / P0 | `REQ-CH-FUN-005`; `ECU-CH-EPB` | Bench motor fault test | `UC-CH-007` |
| `HWE-CH-003` | HWE.3 | Independent `PWR-LV-CRITICAL` rails and eFuse topology such that one trip cannot remove `BBW` and `BBW-RED` | Common-cause supply failure avoidance | ASIL D / P0 | `REQ-CH-ENV-002`, `REQ-CH-ENV-003`; `ECU-CH-BBW-RED` | Supply fault injection | `UC-CH-004` |

## System-Level Requirements (SYS.1 / SYS.2 / SYS.3)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SYS-CH-001` | SYS.1 | Safety Goal SG-CH-01..03 and vehicle braking/stability functional intent | Vehicle-level HARA and regulation | ASIL D / P0 | `REQ-CH-SAF-001`..`003`; `UC-CH-001`..`011` | ATP acceptance | `UC-CH-001`, `UC-CH-006` |
| `SYS-CH-002` | SYS.2 | Allocation of 22 canonical IDs across `SAFETY-ISLAND`, `EDGE-LOCAL`, `HPC-ADAS`, `ZCU-FL/RL/RR` per gates G1–G5 | Determinism plus zonal I/O aggregation | ASIL D / B / P0 | `ECU-CH-*` master catalogue §3 | Architecture review + STP | all UCs |
| `SYS-CH-003` | SYS.2 | `VDC` authority arbiter truncates `ECU-PT-VCU` drive torque and bounds `RWS`/`CAMB`/`ARS` requests | Prevents cross-domain instability | ASIL D / P0 | `REQ-CH-FUN-002`, `REQ-CH-IF-003`; `ECU-CH-VDC` | HIL cross-domain test | `UC-CH-002`, `UC-CH-008` |

## Software-Level Requirements (SWE.1 / SWE.2 / SWE.3 / SWE.4)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SWE-CH-001` | SWE.1 | SSR for dual pedal plausibility, wheel-speed cross-check, IMU residual, E2E verdict and Dem event reporting | Software safety requirements from TSR | ASIL D / P0 | `REQ-CH-SAF-001`, `REQ-CH-DIA-002` | ITP SSR verification | `UC-CH-001`, `UC-CH-004` |
| `SWE-CH-002` | SWE.2 | AUTOSAR CP SWC/RTE/VFB partitioning with E2E Transformer, SecOC, Dem and UDS server; AP/DDS on `HPC-ADAS` | Separation of safety and QM partitions | ASIL D / P0 | `REQ-CH-SEC-002`, `REQ-CH-IF-001`; `ECU-CH-CA` | ITP integration on target stack | `UC-CH-005`, `UC-CH-012` |
| `SWE-CH-003` | SWE.3 | Runnables, debounce counters, PI clamp-force control, state machines and error return codes per §5 | Detailed design verification | ASIL D / P0 | `REQ-CH-PERF-002`, `ALG-CH-003` | UTP branch/MC/DC | `UC-CH-004` |
| `SWE-CH-004` | SWE.4 | Static allocation, bounded loops, dual-inverted safety storage, MISRA C:2025 / CERT C compliance | Code-level defect and upset avoidance | ASIL D / P0 | `REQ-CH-SAF-003`, `SWE4-CH-SAF-005` | Static analysis + UTP | `UC-CH-006` |

## Security Requirements (ISO/SAE 21434)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `SEC-CH-001` | SYS.2 / SWE.2 | Secure boot, HSM key storage, signed A/B anti-rollback on all D2 hosts | UN R156 SUMS and TARA | SEC / P0 | `REQ-CH-SEC-001`; all 22 `ECU-CH-*` | STP negative test with tampered image | `UC-CH-012` |
| `SEC-CH-002` | SYS.2 / SWE.1 | SecOC MAC + freshness on brake/steer/`CA` PDUs; MACsec on Ethernet status; UDS `0x27`/`0x29` for actuator routines | UN R155 CSMS and ISO/SAE 21434 | ASIL D / SEC / P0 | `REQ-CH-SEC-002`, `REQ-CH-SEC-004`; `ECU-CH-VDC`, `ECU-CH-SRS` | ITP replay/auth test | `UC-CH-005`, `UC-CH-011`, `UC-CH-012` |
| `SEC-CH-003` | SYS.1 / SYS.2 | OTA activation gated on safe state; SecOC/MACsec failure preserves driver-controlled braking | Fail-safe cyber incident response | ASIL D / SEC / P1 | `REQ-CH-SEC-003`, `REQ-CH-SEC-005`; `ECU-SY-OTA`, `ECU-SY-SEC` | STP campaign and DoS test | `UC-CH-012` |

## 5. Function and Module Design and Working Concept

**Working concept (end-to-end).** Driver pedal demand and ADS/MRM requests are validated by redundant sensing, protected by AUTOSAR E2E + SecOC, arbitrated by `ECU-CH-VDC` against the stability envelope, and executed by deterministic ASIL-D brake/steering actuators. If the primary `BBW` channel fails, `VDC` commands `ECU-CH-BBW-RED` on an independent supply and CAN FD channel; if both brake channels or ADS confidence fail, the vehicle enters `MRM` → `SAFE_STOP` with `EPB` hold. Zonal chassis comfort/auxiliary I/O stays physically and temporally partitioned from the safety island. Everything below traces to `REQ-CH-FUN-001`..`006`, `REQ-CH-SAF-001`..`005` and `REQ-CH-IF-001`..`005`.

## Vehicle-to-Stack Context Diagram

```mermaid
flowchart LR
  VEH["Vehicle intent: driver pedal steering crash and ODD"]
  REG["Regulations: UN R13 R13-H ISO 26262 ISO 21448 UN R155"]
  DOM["DOM and SYS.1: safety goals SG-CH-01 to SG-CH-03"]
  SYS2["SYS.2: allocation to 22 ECU-CH IDs and gates G1 to G5"]
  HW["HWE: sensors H-bridges lockstep MCUs independent rails"]
  SWE1["SWE.1: SSR E2E plausibility and SSR diagnostics"]
  SWE2["SWE.2: AUTOSAR CP AP SWC RTE VFB"]
  SWE3["SWE.3: runnables state machines debounce PI control"]
  SWE4["SWE.4: static MISRA C guards and dual-inverted flags"]
  ATP["ATP acceptance: track brake ESC and ODD"]
  STP["STP system: fault injection DFA EMC and supply"]
  ITP["ITP integration: E2E SecOC RTE and bus load"]
  UTP["UTP unit: branch MC/DC and bit-flip"]
  VEH --> DOM
  REG --> DOM
  DOM --> SYS2
  SYS2 --> HW
  SYS2 --> SWE1
  SWE1 --> SWE2
  SWE2 --> SWE3
  SWE3 --> SWE4
  DOM -. "paired acceptance" .-> ATP
  SYS2 -. "paired system test" .-> STP
  SWE2 -. "paired integration test" .-> ITP
  SWE4 -. "paired unit test" .-> UTP
```

## System Architecture Diagram

```mermaid
flowchart TD
  subgraph SENS["Sensors and peripheral buses"]
    WSS["Four wheel-speed sensors"]
    IMU["IMU yaw rate and accelerations"]
    PEDAL["Dual pedal travel and force sensors"]
    STRSENS["Dual steering torque and angle sensors"]
    PSI5["PSI5 satellite crash accelerometers"]
    TPMSRF["TPMS RF receiver and wheel transmitters"]
  end
  subgraph ISLAND["Deterministic ASIL-D safety island and edge"]
    PED["ECU-CH-PED pedal simulator"]
    ABS["ECU-CH-ABS and ECU-CH-TCS slip loops"]
    ESC["ECU-CH-ESC and ECU-CH-EBCM stability"]
    HSA["ECU-CH-HSA launch hold"]
    VDC["ECU-CH-VDC dynamics coordinator"]
    BBW["ECU-CH-BBW primary BbW"]
    BBR["ECU-CH-BBW-RED independent backup"]
    EPS["ECU-CH-EPS steering assist"]
    RWS["ECU-CH-RWS rear steering"]
    SRS["ECU-CH-SRS and ECU-CH-CRASH restraint"]
  end
  subgraph HPC["ADAS compute tier G3 with safety gate G4"]
    CA["ECU-CH-CA prediction and MRM planning"]
  end
  subgraph ZONES["Zonal I/O G2 with hardware safety partitions G4"]
    ZFL["ZCU-FL: ECU-CH-PED-PROT pyro partition and AVAS"]
    ZRL["ZCU-RL: ECU-CH-EPB ASIL-D partition ECU-CH-ASUS SCM CDC"]
    ZRR["ZCU-RR: ECU-CH-ARS ECU-CH-CAMB ECU-CH-TPMS"]
  end
  subgraph ACT["Physical actuators"]
    HYD["Hydraulic modulator and friction calipers"]
    EMB["Electromechanical primary and backup calipers"]
    STR["Steering rack rear rack and camber actuators"]
    SUSP["Air springs damping valves and anti-roll bar"]
    PYRO["Airbags tensioners active hood and AVAS speaker"]
  end
  subgraph PWR["Independent power and lifecycle"]
    EFUSE["PWR-LV-CRITICAL CRIT-1 and CRIT-2 eFuses"]
    OTA["ECU-SY-OTA UCM DCM DEM SEC and EDR"]
  end
  WSS --> ABS
  WSS --> ESC
  IMU --> ESC
  IMU --> VDC
  PEDAL --> PED
  STRSENS --> EPS
  STRSENS --> VDC
  PSI5 --> SRS
  TPMSRF --> ZRR
  PED -- "Dual E2E P05" --> BBW
  PED -- "Dual E2E P05" --> ESC
  CA -- "Direct ASIL-D E2E plus SecOC" --> VDC
  CA -- "MRM decel request" --> BBW
  CA -- "MRM steer request" --> EPS
  VDC -- "Yaw and torque authority" --> ESC
  VDC -- "Torque truncation" --> EFUSE
  ESC --> HYD
  ABS --> HYD
  HSA --> HYD
  BBW --> EMB
  BBR -- "Independent supply and CAN FD" --> EMB
  EPS --> STR
  RWS --> STR
  SRS --> PYRO
  ZFL -- "Gated pyro and AVAS" --> PYRO
  ZRL -- "ASIL-D EPB clamp and LIN valve I/O" --> EMB
  ZRL --> SUSP
  ZRR --> SUSP
  OTA -- "Signed A/B and UDS over DoIP" --> VDC
  EFUSE --> BBW
  EFUSE --> BBR
  EFUSE --> SRS
```

Note: the `VDC -- "Torque truncation" --> EFUSE` edge is a documentation shorthand for the cross-domain powertrain/eFuse arbitration interface; torque truncation signals actually terminate at `ECU-PT-VCU` (see `REQ-CH-IF-003`), while `EFUSE` supplies independent rails to the safety island.

## Functional and Algorithmic Flow Diagram

```mermaid
flowchart TD
  START["Cycle start 2 to 5 ms illustrative"] --> E2E{"E2E CRC counter and timeout OK"}
  E2E -- "NO" --> SAFE["Apply safe state and report Dem DTC"]
  E2E -- "YES" --> SECOC{"SecOC MAC and freshness OK on CA and ADAS"}
  SECOC -- "NO" --> CANCEL["Cancel ADAS request keep driver braking"]
  SECOC -- "YES" --> PLAUS{"Dual pedal IMU steering and wheel plausibility OK"}
  PLAUS -- "NO" --> DEGRADE["Inhibit affected channel and degrade"]
  PLAUS -- "YES" --> ODD{"CA ODD and SOTIF confidence valid"}
  ODD -- "NO" --> CANCEL
  ODD -- "YES" --> DEMAND["Compute driver plus constrained CA demand"]
  DEMAND --> SLIP{"Wheel slip or yaw deviation above threshold"}
  SLIP -- "YES" --> STAB["ABS ESC TCS modulation and torque truncation"]
  SLIP -- "NO" --> BBWCHK{"Primary BBW actuator and supply healthy"}
  STAB --> BBWCHK
  BBWCHK -- "YES" --> APPLY["Primary clamp and hydraulic force closed loop"]
  BBWCHK -- "NO" --> REDCHK{"BBW-RED independent channel healthy"}
  REDCHK -- "YES" --> RED["Switchover to independent backup braking"]
  REDCHK -- "NO" --> MRM["MRM to SAFE_STOP and EPB hold"]
  APPLY --> VERIFY{"Achieved deceleration and clamp force plausible"}
  RED --> VERIFY
  VERIFY -- "NO" --> SAFE
  VERIFY -- "YES" --> END["Publish status freeze frame and next cycle"]
  SAFE --> MRM
  CANCEL --> END
  DEGRADE --> END
```

## Interaction Sequence Diagram

```mermaid
sequenceDiagram
  participant DRV as Driver
  participant PED as ECU-CH-PED
  participant CA as ECU-CH-CA
  participant VDC as ECU-CH-VDC
  participant BBW as ECU-CH-BBW
  participant RED as ECU-CH-BBW-RED
  participant EPS as ECU-CH-EPS
  participant VCU as ECU-PT-VCU
  participant DEM as Dem and EDR
  DRV->>PED: Pedal travel and force demand
  PED->>BBW: Dual demand channels E2E P05
  CA->>VDC: AEB decel and MRM steer request E2E plus SecOC
  VDC->>VCU: Truncate drive torque and release regen
  VDC->>BBW: Final friction deceleration command
  VDC->>EPS: Lateral stability torque limit
  BBW-->>VDC: Clamp force actual and actuator health
  Note over BBW,RED: Inject primary BBW supply loss fault
  BBW-->>DEM: Report C1A00 fail-silent
  BBW-->>VDC: Channel lost E2E timeout
  VDC->>RED: Independent backup deceleration request
  RED-->>VDC: Backup clamp force on independent CAN FD
  EPS-->>VDC: Assist fade and mechanical linkage retained
  VDC-->>CA: Intervention active and achieved deceleration
  VDC-->>DEM: Freeze frame and EDR safety snapshot
```

## SWC and Software Architecture Diagram

```mermaid
flowchart TB
  subgraph CP["AUTOSAR Classic Platform on safety island and ZCU"]
    APP["Application SWCs: SWC-CH-PED-DUAL SWC-CH-BBW-FORCE SWC-CH-BBW-SWITCH SWC-CH-VDC-COORD SWC-CH-ESC-STAB SWC-CH-ABS-SLIP SWC-CH-SRS-SAFING SWC-CH-EPB-CTRL"]
    RTE["RTE and VFB with E2E Transformer"]
    BSW["BSW: Com E2E SecOC Dem DCM UdsCan FEE Wdg If Mcal"]
    OS["OSEK/AUTOSAR OS: ASIL-D partitioned tasks and timing protection"]
  end
  subgraph AP["AUTOSAR Adaptive Platform on HPC-ADAS"]
    CAAPP["SWC-CH-CA-PRED SWC-CH-CA-MRM SWC-CH-CA-SOTIF"]
    SOME["SOME/IP and DDS with E2E protection"]
    UCMA["UCM and crypto stack"]
  end
  subgraph SAF["Safety mechanisms"]
    LOCK["Lockstep core and hardware safety monitor"]
    INV["Dual-inverted pyro and BbW-release enable storage"]
    MON["Independent supply and clock supervisor"]
  end
  APP --> RTE
  RTE --> BSW
  BSW --> OS
  CAAPP --> SOME
  SOME --> RTE
  UCMA --> BSW
  LOCK --> APP
  INV --> APP
  MON --> OS
```

## State Flow and State Machine

```mermaid
stateDiagram-v2
  [*] --> OFF
  OFF --> LV_INIT: IG_ON or crash wake
  LV_INIT --> ARMED: All ASIL-D channels healthy
  LV_INIT --> DEGRADED: Self-test failure
  ARMED --> NORMAL_BRAKE: Pedal or CA demand
  NORMAL_BRAKE --> ABS_ACTIVE: Wheel slip above limit
  NORMAL_BRAKE --> ESC_ACTIVE: Yaw deviation above limit
  ABS_ACTIVE --> ARMED: Slip cleared
  ESC_ACTIVE --> ARMED: Yaw converged
  ARMED --> BBW_DEGRADED: Primary BBW fault
  BBW_DEGRADED --> MRM: Backup brake fault or ADS fail-operational event
  NORMAL_BRAKE --> MRM: Unrecoverable instability
  ARMED --> CRASH_RESTRAINT: Crash plus safing confirmed
  MRM --> SAFE_STOP: Standstill and EPB applied
  DEGRADED --> SERVICE: Fault confirmed
  CRASH_RESTRAINT --> SERVICE: Post-crash lockout
  SAFE_STOP --> SERVICE: Diagnostic reset and repair
  SERVICE --> LV_INIT: Service complete
  ARMED --> OFF: IG_OFF and quiescent timer
```

## Module Design and Code-Level Design

**SWE.3 module contract — `MOD-CH-BBW-SWITCH` (`SWC-CH-BBW-SWITCH`, ASIL D, FTTI 20 ms *(illustrative)*).**

| Contract item | Specification |
|---|---|
| Ports / inputs | `CH_PED_Demand_a`, `CH_PED_Demand_b` (m/s², E2E P05); `CH_BBW_ClampAct` (kN); `CH_BBW_Health` (uint8); `CH_BBR_Health` (uint8); `CH_VDC_DecelReq` (m/s², E2E + SecOC) |
| Ports / outputs | `CH_BBW_ClampCmd` (kN), `CH_BBR_Cmd` (kN, independent CAN FD), `CH_BBW_ActivePath` (enum), `Dem_EventId` |
| Runnable | `RE_BBW_Switchover_10ms` scheduled on 10 ms *(illustrative)* ASIL-D task with timing protection |
| Internal data | `uint16 PedalDivergenceTimer`, `uint16 E2ETimeoutCounter`, `uint8 ActivePath`, `uint16 SafetyEnable` / `uint16 SafetyEnableInv` (dual-inverted), `static const` hysteresis table |
| Error handling | E2E verdict != `E2E_E_OK` → fail-silent primary; divergence > 10 % for > 30 ms *(illustrative)* → inhibit primary; return `E_NOT_OK` and `Dem_ReportErrorStatus` |

```c
/* SWE.4: MISRA C:2025 / CERT C oriented safety guard, static allocation only */
#include "E2E.h"
#include "Dem.h"

#define CH_E2E_OK               (0U)
#define CH_OK                   (0U)
#define CH_NOT_OK               (1U)
#define CH_ENABLE_MAGIC         (0xA55AU)
#define CH_ENABLE_INVERSE       (0x5AA5U)
#define CH_DIV_TOLERANCE_PCT    (10U)   /* illustrative */
#define CH_DIV_DEBOUNCE_MS      (30U)   /* illustrative */

typedef struct {
    uint16 enable;
    uint16 enable_inv;
    uint16 divergence_ms;
    uint8  active_path;
} ChSwitchState;

static ChSwitchState ch_switch; /* static storage, no dynamic allocation */

uint8 Ch_Switchover_Step(const uint16 ped_a_e2e,
                         const uint16 ped_b_e2e,
                         const uint16 demand_a,
                         const uint16 demand_b,
                         const uint8  primary_health,
                         const uint8  backup_health,
                         uint16 * const cmd_out)
{
    uint8 ret = CH_NOT_OK;
    uint16 diff;
    uint16 limit;

    if ((cmd_out == NULL_PTR) || (backup_health == 0U)) {
        (void)Dem_ReportErrorStatus(DEM_EVENT_ID_C1A00, DEM_EVENT_STATUS_FAILED);
        return CH_NOT_OK;
    }

    /* Dual-inverted enable check before any actuation path is authorised */
    if ((ch_switch.enable != CH_ENABLE_MAGIC) ||
        (ch_switch.enable_inv != CH_ENABLE_INVERSE)) {
        *cmd_out = 0U;
        return CH_NOT_OK;
    }

    diff = (demand_a > demand_b) ? (demand_a - demand_b) : (demand_b - demand_a);
    limit = (demand_b / CH_DIV_TOLERANCE_PCT);
    if ((ped_a_e2e == CH_E2E_OK) && (ped_b_e2e == CH_E2E_OK) &&
        (diff <= limit)) {
        ch_switch.divergence_ms = 0U;
    } else {
        ch_switch.divergence_ms += 10U; /* 10 ms illustrative task period */
        if (ch_switch.divergence_ms > CH_DIV_DEBOUNCE_MS) {
            (void)Dem_ReportErrorStatus(DEM_EVENT_ID_C0040, DEM_EVENT_STATUS_FAILED);
        }
    }

    if ((primary_health == 1U) && (ch_switch.divergence_ms <= CH_DIV_DEBOUNCE_MS)) {
        ch_switch.active_path = 1U;
        *cmd_out = demand_a;
        ret = CH_OK;
    } else {
        ch_switch.active_path = 2U;
        *cmd_out = demand_b;   /* independent backup path */
        (void)Dem_ReportErrorStatus(DEM_EVENT_ID_C1A00, DEM_EVENT_STATUS_FAILED);
        ret = CH_OK;
    }
    return ret;
}
```

The module implements `REQ-CH-IF-002`, `REQ-CH-SAF-002` and `SWE4-CH-SAF-005`; `UTP-CH-SAF-005` verifies both inverted-flag corruption and pedal-divergence debounce boundaries.

### SWE.3 Module Data-Flow and Safety-Guard Decision

```mermaid
flowchart TD
  IN["Dual pedal demand a and b plus E2E verdicts"] --> INV{"Dual-inverted enable flags valid"}
  INV -- "NO" --> ZERO["Force zero command and report Dem C0040"]
  INV -- "YES" --> DIFF{"Pedal divergence within tolerance and debounce"}
  DIFF -- "NO" --> ZERO
  DIFF -- "YES" --> PRIM{"Primary BBW health OK"}
  PRIM -- "YES" --> CMD["Publish CH_BBW_ClampCmd on primary path"]
  PRIM -- "NO" --> BACK{"BBW-RED independent channel OK"}
  BACK -- "YES" --> REDOUT["Publish CH_BBR_Cmd and report C1A00"]
  BACK -- "NO" --> MRMOUT["Request MRM to SAFE_STOP and EPB hold"]
  ZERO --> END["Return state and freeze frame to VDC"]
  CMD --> END
  REDOUT --> END
  MRMOUT --> END
```

## 6. Complete Per-Canonical-ID Derivation (All 22 `ECU-CH-*`)

Host, SoC class and baseline safety class align with the [master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md). All FTTI, cycle times, current and memory figures are *(illustrative)* / *(assumption)* pending OEM HARA and HIL verification; ASIL values are *(illustrative)* unless derived from the cited UN R13/R13-H or ISO 26262-9 Table 1 basis. `SWCs` lists the derived AUTOSAR software components; every SWC maps to `SWE.2`/`SWE.3` and `UTP` unit tests. DTC codes are *(illustrative)* representative families from the [D2 baseline §11](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md).

| ID | Role | Host | SoC class | Stack | SWCs (minimum 3) | Safety (ASIL / FTTI / safe state) | Gate | Signals / services | Failure modes / DTC |
|---|---|---|---|---|---|---|---|---|---|
| `ECU-CH-ABS` | Anti-lock wheel slip regulation | `SAFETY-ISLAND` | AURIX TC3x | CAN FD, wheel-speed I/F, E2E P05 | `SWC-CH-ABS-WSS`, `SWC-CH-ABS-SLIP`, `SWC-CH-ABS-MOD`, `SWC-CH-ABS-DIA` | ASIL D *(illustrative)* / 10 ms *(illustrative)* / disable affected wheel, retain base braking | G1, G5 | `CH_WSS_1..4` (rpm), `CH_ABS_ValveCmd`, `CH_ABS_Active`, UDS `0x19`/`0x31` | Wheel-speed open/short, modulator valve stuck, pump timeout; `C0035`–`C0048`, `C1095` |
| `ECU-CH-ESC` | Yaw and lateral stability control | `SAFETY-ISLAND` | AURIX TC4x | CAN FD, E2E P04, SecOC | `SWC-CH-ESC-YAW`, `SWC-CH-ESC-STAB`, `SWC-CH-ESC-PRES`, `SWC-CH-ESC-E2E` | ASIL D / 10–20 ms *(illustrative)* / conservative friction braking, cancel ADAS yaw request | G1 | `CH_IMU_YawRate` (deg/s), `CH_ESC_YawErr`, `CH_ESC_PressureCmd`, `CH_VDC_TorqueLimit` | IMU implausibility, pressure sensor drift, E2E loss; `C0035`–`C0048`, `U0121` |
| `ECU-CH-TCS` | Drive-wheel traction control | `SAFETY-ISLAND` | AURIX TC3x | CAN FD, E2E P05 | `SWC-CH-TCS-SLIP`, `SWC-CH-TCS-TRQ`, `SWC-CH-TCS-BRD`, `SWC-CH-TCS-DIA` | ASIL D / 20 ms *(illustrative)* / zero torque-truncation request, release differential brake | G1, G5 | `CH_TCS_TorqueCut` (Nm), `CH_WSS_1..4`, `CH_TCS_BrakeDiff` | Torque request stale, drive-wheel slip misestimate; `C0035`–`C0048`, `U0293` |
| `ECU-CH-SRS` | Airbag control module and restraint firing | `SAFETY-ISLAND` | AURIX TC3x | CAN FD, PSI5 | `SWC-CH-SRS-ACC`, `SWC-CH-SRS-CRASH`, `SWC-CH-SRS-SAFING`, `SWC-CH-SRS-SQUIB` | ASIL D / 10 ms *(illustrative)* / disable affected firing loop, latched airbag warning | G1, G5 | `CH_CRASH_Pulse`, `CH_SRS_FireCmd`, PSI5 satellite frames, UDS `0x19`/`0x31` safing test | Squib resistance out of range, capacitor charge fail, unintended firing risk; `B0001`–`B0050` |
| `ECU-CH-BBW` | Brake-by-Wire primary actuator control | `SAFETY-ISLAND` | AURIX TC4x dual-core lockstep | CAN FD + redundant 100/1000BASE-T1, E2E P05/P04, SecOC, MACsec | `SWC-CH-BBW-PEDREQ`, `SWC-CH-BBW-FORCE`, `SWC-CH-BBW-SWITCH`, `SWC-CH-BBW-E2E` | ASIL D / 20 ms *(illustrative)* / fail-silent primary, handover to `BBW-RED`, then `SAFE_STOP` | G1, G4 | `CH_PED_Demand_a/b` (m/s²), `CH_BBW_ClampCmd` (kN), `CH_BBW_ClampAct`, `CA_AEB_DecelReq` | Clamp force deviation, rail undervoltage, E2E/SecOC loss, compute lockstep fault; `C1A00`, `U0121` |
| `ECU-CH-ASUS` | Adaptive suspension and ride actuation | `ZCU-RL/RR` | S32K3 | CAN FD, LIN | `SWC-CH-ASUS-HEIGHT`, `SWC-CH-ASUS-VALVE`, `SWC-CH-ASUS-DIA` | ASIL B *(illustrative)* / 50 ms *(illustrative)* / hold current ride height, inhibit valves | G2 | `CH_ASUS_Height_1..4` (mm), `CH_ASUS_ValveCmd`, `CH_ASUS_Compressor` | Air-spring valve open/short, height sensor implausible, compressor stall; `C1C00` |
| `ECU-CH-EPS` | Electric power steering assist and ADAS lateral gate | `SAFETY-ISLAND` | AURIX TC4x | CAN FD, direct ADAS safety channel, SecOC | `SWC-CH-EPS-ASSIST`, `SWC-CH-EPS-TORQ`, `SWC-CH-EPS-MCTR`, `SWC-CH-EPS-ADAS` | ASIL D / 10 ms *(illustrative)* / assist fade-out, mechanical linkage retained | G1, G4 | `CH_EPS_AssistTrq` (Nm), `CH_SteerAng` (deg), `CA_MRM_SteerReq`, UDS `0x31` angle learn | Dual torque/angle divergence, inverter phase-current fault, stale ADAS command; `C0460`, `U0121` |
| `ECU-CH-CA` | Collision avoidance prediction and MRM supervision | `HPC-ADAS` | ADAS SoC + safety island | DDS / SOME/IP, CAN FD, E2E P04, SecOC | `SWC-CH-CA-PRED`, `SWC-CH-CA-MRM`, `SWC-CH-CA-REQ`, `SWC-CH-CA-SOTIF` | ASIL D + ISO 21448 SOTIF / 50 ms *(illustrative)* / cancel AEB/MRM on ODD or confidence loss | G3, G4 | `CA_AEB_DecelReq` (m/s²), `CA_MRM_SteerReq` (deg), ODD status, confidence DID | False-positive obstacle, perception degradation, stale prediction, unauthenticated request; `U0293` |
| `ECU-CH-HSA` | Hill start assist | `EDGE-LOCAL` merged in `ESC`/`EBCM` | AURIX TC3x | CAN FD, E2E P05 | `SWC-CH-HSA-GRADE`, `SWC-CH-HSA-HOLD`, `SWC-CH-HSA-REL` | ASIL D / 20 ms *(illustrative)* / release brake hold, inhibit launch interlock | G1, G5 | `CH_HSA_GradeEst` (%), `CH_HSA_HoldCmd`, `CH_HSA_ReleaseOk` | Grade/standstill misestimate, stuck hold causing brake-drive conflict; `C0040`, `C1095` |
| `ECU-CH-EPB` | Electronic parking brake with hardware-isolated ZCU partition | `ZCU-RL` safety partition | S32K3 | CAN FD, LIN, E2E P05 | `SWC-CH-EPB-CTRL`, `SWC-CH-EPB-CLAMP`, `SWC-CH-EPB-SAFETY` | ASIL D / 100 ms *(illustrative)* / re-apply EPB, request `BBW` hold, warn driver | G2, G4 | `CH_EPB_ApplyReq`, `CH_EPB_ClampAct` (kN), `CH_EPB_HoldState`, UDS `0x31` | Clamp loss, rear motor H-bridge short, partition FFI violation, independent hold supply loss; `C1A10` *(illustrative)*, `U0121` |
| `ECU-CH-RWS` | Rear-wheel steering control | `EDGE-LOCAL` | AURIX TC3x | CAN FD, E2E P05 | `SWC-CH-RWS-LIM`, `SWC-CH-RWS-CTRL`, `SWC-CH-RWS-PLAUS`, `SWC-CH-RWS-DIA` | ASIL D / 20 ms *(illustrative)* / neutral rear angle and speed-dependent inhibit | G1 | `CH_RWS_AngleCmd` (deg), `CH_RWS_AngleAct_1/2`, `CH_VDC_RWS_Limit` | Rear angle feedback out of envelope, end-stop stall, dual angle divergence; `C1B00` |
| `ECU-CH-ARS` | Active roll stabilisation | `ZCU-RR` | S32K3 | CAN FD | `SWC-CH-ARS-ROLL`, `SWC-CH-ARS-TORQ`, `SWC-CH-ARS-DIAG` | ASIL B *(illustrative)* / 50 ms *(illustrative)* / zero anti-roll torque, passive bar | G2 | `CH_ARS_RollRate` (deg/s), `CH_ARS_TorqueCmd` (Nm), `CH_ARS_PressAct` | Vane pressure fault, roll-rate sensor drift, torque beyond `VDC` envelope; `C1C00` |
| `ECU-CH-TPMS` | Tire pressure monitoring and wheel-ID registry | `ZCU-RR` | S32K3 + RF | LIN / RF 433 MHz *(illustrative)* | `SWC-CH-TPMS-RF`, `SWC-CH-TPMS-PRES`, `SWC-CH-TPMS-BATT`, `SWC-CH-TPMS-RELEARN` | ASIL B *(illustrative)* / 1 s *(illustrative)* / pressure warning to cluster, tire-radius correction default | G2 | `CH_TPMS_Press_1..4` (kPa), `CH_TPMS_Temp`, wheel-ID DID, UDS `0x31` relearn | Missing RF ID, low pressure, transmitter battery low, wheel-ID mismatch; `C0750`–`C0765` |
| `ECU-CH-VDC` | Vehicle dynamics control and yaw authority arbiter | `SAFETY-ISLAND` | AURIX TC4x | CAN FD, Ethernet, E2E P04, SecOC, MACsec | `SWC-CH-VDC-FUSE`, `SWC-CH-VDC-COORD`, `SWC-CH-VDC-ARB`, `SWC-CH-VDC-E2E` | ASIL D / 5 ms *(illustrative)* / brake/steer authority to driver path, MRM if unstable | G1, G4 | `CH_VDC_YawTarget`, `CH_VDC_TorqueLimit`, `CH_VDC_RWS_Limit`, `CH_VDC_ARB_State` | IMU/steering plausibility loss, E2E heartbeat timeout, arbitration deadlock; `C0460`, `U0121`, `U0293` |
| `ECU-CH-SCM` | Suspension control module and ride-height supply | `ZCU-RL` | S32K3 | CAN FD / LIN | `SWC-CH-SCM-SUPPLY`, `SWC-CH-SCM-LEVEL`, `SWC-CH-SCM-VALVE` | ASIL B *(illustrative)* / 50 ms *(illustrative)* / hold tank pressure and current level | G2 | `CH_SCM_TankPress` (kPa), `CH_SCM_Level_1..4`, `CH_SCM_ValveCmd` | Compressor over-temperature, valve block leak, height calibration drift; `C1C00` |
| `ECU-CH-EBCM` | Brake control module merging ABS+ESC+TCS+HSA | `SAFETY-ISLAND` | AURIX TC4x | CAN FD, E2E P05/P04 | `SWC-CH-EBCM-ABS`, `SWC-CH-EBCM-ESC`, `SWC-CH-EBCM-HYD`, `SWC-CH-EBCM-SAFETY` | ASIL D / 10 ms *(illustrative)* / hydraulic fallback retained, ABS/ESC degraded with warning | G1, G5 | `CH_EBCM_PressCmd`, `CH_WSS_1..4`, `CH_PED_Demand_a/b`, UDS valve self-test | Integrated modulator pump/valve fault, certified algorithm reuse mismatch; `C0035`–`C0048`, `C1095` |
| `ECU-CH-PED` | Pedal simulator and pedal feel | `SAFETY-ISLAND` | AURIX TC3x | CAN FD, redundant pedal sensors, E2E P05 | `SWC-CH-PED-DUAL`, `SWC-CH-PED-FEEL`, `SWC-CH-PED-DEMAND`, `SWC-CH-PED-SAFETY` | ASIL D / 10 ms *(illustrative)* / fail-silent electronic demand, fallback path via `BBW-RED` | G1, G4 | `CH_PED_Demand_a`, `CH_PED_Demand_b`, `CH_PED_FeedbackTrq`, E2E Data ID pairs | Dual-channel divergence, stuck pedal sensor, force-feedback motor fault; `C0040`–`C0042` |
| `ECU-CH-BBW-RED` | Brake-by-Wire redundancy and independent backup | `SAFETY-ISLAND` | AURIX TC3x independent supply | CAN FD, direct battery feed, E2E P05, SecOC | `SWC-CH-BBR-MON`, `SWC-CH-BBR-DEM`, `SWC-CH-BBR-ACT`, `SWC-CH-BBR-DIA` | ASIL D, `B(D)+B(D)` candidate pending DFA / 20 ms *(illustrative)* / MRM to `SAFE_STOP` and EPB | G1, G4 | `CH_BBR_Cmd` (kN), `CH_BBR_ClampAct`, `CH_BBR_SupplyOK`, independent heartbeat | Backup actuator fault, independent supply loss, common-cause CAN FD failure; `C1A01`, `U0121` |
| `ECU-CH-CAMB` | Active camber / toe actuator | `ZCU-RR` | S32K3 | CAN FD / LIN | `SWC-CH-CAMB-KIN`, `SWC-CH-CAMB-CTRL`, `SWC-CH-CAMB-GUARD` | ASIL B *(illustrative)* / 50 ms *(illustrative)* / neutral camber/toe and speed inhibit | G2 | `CH_CAMB_TargetDeg`, `CH_CAMB_ActDeg_1/2`, `CH_VDC_CAMB_Limit` | End-stop stall, dual angle divergence, thermal derate; `C1B00` |
| `ECU-CH-CDC` | Continuous damping control | `ZCU-RL` | S32K3 | LIN / CAN FD | `SWC-CH-CDC-SKY`, `SWC-CH-CDC-VALVE`, `SWC-CH-CDC-DIAG` | ASIL B *(illustrative)* / 20 ms *(illustrative)* / passive damping, hold last safe current | G2 | `CH_CDC_ValveCurrent_1..4` (A), `CH_CDC_BodyAccel`, UDS valve characterisation | Proportional valve open/short, piston-velocity sensor implausible; `C1C00` |
| `ECU-CH-CRASH` | Crash and restraint sensor interface | `SAFETY-ISLAND` | AURIX TC3x | PSI5, CAN FD | `SWC-CH-CRASH-PSI5`, `SWC-CH-CRASH-CLASS`, `SWC-CH-CRASH-IF` | ASIL D / 10 ms *(illustrative)* / inhibit affected deployment path, latch warning | G1 | `CH_CRASH_Pulse`, `CH_CRASH_Class`, PSI5 satellite status | PSI5 satellite dropout, crash classification mismatch, safing disagreement; `B0001`–`B0050` |
| `ECU-CH-PED-PROT` | Pedestrian protection active hood and AVAS | `ZCU-FL` hardware safety partition | S32K3 | CAN FD, pyro / acoustic driver | `SWC-CH-PEDP-SENSE`, `SWC-CH-PEDP-PYRO`, `SWC-CH-PEDP-AVAS`, `SWC-CH-PEDP-PART` | ASIL D (pyro) / QM–ASIL A (AVAS) *(illustrative)* / lockout firing loop, safe acoustic mute | G2, G4 | `CH_PEDP_ImpactConf`, `CH_PEDP_HoodFire`, `CH_PEDP_AVAS_State`, UDS safing routine | Hood pyro short, hinge sensor fault, partition FFI violation, AVAS amplifier fault; `B0001`–`B0050` *(illustrative)*, `U0121` |

**Packaging consolidation note.** Under `VAR-CEV-001` / `VAR-CVAN-001`, `ABS` + `ESC` + `TCS` + `HSA` may be consolidated into `ECU-CH-EBCM`, and `ASUS` + `SCM` + `CDC` may share one suspension controller, but the 22 functional IDs remain the single source of truth for safety goals, DTC ownership and `ATP`/`STP` coverage so packaging changes never drop an `Implements` trace.

---

## 7. Spec Kit Implementation Slicing and Trace Closure

| Spec Kit task slice | Levels | Deliverable | V-Model artifact | Status gate |
|---|---|---|---|---|
| `TASK-CH-01` Domain intent and HARA | `DOM`, `SYS.1` | `spec.md` with 12 `UC-CH-*`, 40 `REQ-CH-*`, SG-CH-01..03 | `requirements.md`, `acceptance.md`, `hazard-analysis.md`, `ATP-CH-*` | **Status**: Approved *(target)* |
| `TASK-CH-02` Allocation and Fault Tree / DFA | `SYS.2`, `HWE` | 22-ID allocation, `B(D)+B(D)` independence proof | `system-design.md`, `STP-CH-*`, FMEDA | **Status**: Approved *(target)* |
| `TASK-CH-03` SWC and communication design | `SWE.1`, `SWE.2` | `SWC-CH-*` interfaces, E2E/SecOC matrix, RTE config | `architecture-design.md`, `ITP-CH-*`, `plan.md` | **Status**: Approved *(target)* |
| `TASK-CH-04` Module and code implementation | `SWE.3`, `SWE.4` | `MOD-CH-*`, MISRA C:2025 guarded actuation | `module-design.md`, `UTP-CH-*`, `tasks.md` | **Status**: Approved *(target)* |
| `TASK-CH-05` Bidirectional trace verification | all | Trace closure over `REQ` ↔ `ATP` ↔ `SYS`/`HAZ` ↔ `STP` ↔ `ARCH` ↔ `ITP` ↔ `MOD` ↔ `UTP` | `traceability-matrix.md` | **Status**: Approved *(target)* |

---

## Reality Cross-Check

- **Regulatory reality vs. architecture superset.** UN R13-H mandates 6.43 m/s² Type-0 service braking, 2.44 m/s² secondary braking, 20 % parking gradient and <= 0.6 s worst-axle response, with ABS adhesion utilisation epsilon >= 0.75 and ESC individual four-wheel braking ([EUR-Lex 42025X0003](https://eur-lex.europa.eu/eli/reg/2025/3/oj), accessed 2026-12-26; [R13-H Rev.3](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2015/R13hr3e_.pdf), accessed 2026-12-26). This confirms the D2 performance envelope, but the 22 `ECU-CH-*` IDs are a *functional* superset: production cars typically merge `ABS`/`ESC`/`TCS`/`HSA` into a single brake control module, so 22 physical ECUs is not a production claim.
- **ASIL decomposition is conditional, not automatic.** ISO 26262-9 Table 1 permits `B(D) + B(D)` for ASIL D, yet the 10 FIT / 10^-7 h ASIL D random-hardware benchmark for loss of braking ([SAE brake whitepaper](https://brx-content.fullsight.org/site/binaries/content/assets/sae-org/content/landing-page/brake-whitepaper/brake_whitepaper.pdf), accessed 2026-12-26) and Clause 7 DFA require independent supply, clock, communication and actuator paths. Shared 12 V feeds, a shared crystal or identical software on both BbW channels would invalidate the decomposition; `REQ-CH-SAF-002` therefore keeps decomposition conditional and falls back to full ASIL D on both channels.
- **Zonal consolidation vs. ASIL propagation.** Hosting `ECU-CH-EPB` and `ECU-CH-PED-PROT` in ZCUs forces either certifying the shared ZCU to ASIL D or providing a hardware-isolated freedom-from-interference boundary; SAE 2026-01-0811 explicitly frames safety islands, power-domain redundancy and hardware partitioning as the assurance mechanism for AI-enabled SDV brake functions ([SAE 2026-01-0811](https://saemobilus.sae.org/papers/architecting-safety-critical-systems-ai-enabled-software-defined-vehicles-a-compute-timing-isolation-framework-a-brake-system-case-study-2026-01-0811), accessed 2026-12-26). The separate lockstep safety MCU / hardware firewall recommendation in §3.3 and §6 reflects this reality, not a claim of a specific production ZCU.
- **BbW electrical-storage and ADS amendments are current.** R13-H amendment 6 adds static nine-actuation endurance limits for electrical storage (8.0 m/s² demand cap, 8.0 s actuations, >= 5.0 s interval), and WP.29 2026/8/Rev.1 adds ADS braking warning forwarding and dedicated test activation ([R013Hr4am6e](https://unece.org/sites/default/files/2025-07/R013Hr4am6e.pdf), accessed 2026-12-26; [WP.29 2026/8/Rev.1](https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-8-Rev.1e.pdf), accessed 2026-12-26). `REQ-CH-PERF-004` and `UC-CH-005` incorporate both.
- **SOTIF boundary is genuine.** ISO 21448:2022 addresses false-positive AEB and perception-triggered hazards without E/E failure ([ISO 21448:2022](https://www.iso.org/standard/77490.html?browse=tc), accessed 2026-12-26; [SAE SOTIF paper](https://saemobilus.sae.org/downloads/articles/2024-01-2643/Full%20Text%20PDF), accessed 2026-12-26), so `ECU-CH-CA` cannot be assured by ISO 26262 alone; the ODD/confidence fallback in `REQ-CH-SAF-004` is a design derivation requiring scenario validation.
- **Open calibration and evidence gaps.** FTTI (10–20 ms), cycle times, pedal divergence threshold and debounce, `BBW-RED` switchover time, E2E profile selection per PDU, SecOC freshness sync, ZCU ASIL-D partition evidence, TPMS RF thresholds, 12 V supply sizing, thermal derate setpoints and SOTIF triggering-condition catalogue remain *(illustrative)* / *(assumption)* pending OEM HARA, FMEDA/DFA, vehicle network simulation, HIL timing measurement and regional type approval. The C snippet in §5 is an illustrative SWE.4 pattern, not production-certified code.
`REQ-CH-FUN-001`, `REQ-CH-SAF-001` and `REQ-CH-VAR-001` respond to the chassis and brake-by-wire evidence in `G2-006`, `G2-007`, `G2-008`, `G2-014`, `G2-035`, `G4-010`, `W3-039` and `W7-004`, covering actuator coordination, redundant fallback, road-preview degradation, regen blending and timing under load.

## References

1. ISO 26262-9:2018 — Road vehicles, functional safety, Part 9: ASIL-oriented and safety-oriented analyses (Clause 5 Table 1, Clause 7 DFA) — [iso.org](https://www.iso.org/standard/68391.html) and [public preview PDF](https://cdn.standards.iteh.ai/samples/68391/9c2855b8649b432f8192125999a5e01a/ISO-26262-9-2018.pdf) — accessed 2026-12-26.
2. TI — Introduction to ASIL decomposition (ISO 26262-9:2018 Table 1 schema) — [ti.com PDF](https://www.ti.com/lit/fs/sway028/sway028.pdf) — accessed 2026-12-26.
3. Infineon — ASIL decomposition: ISO 26262, Table 1 and dependent-failure independence — [community.infineon.com](https://community.infineon.com/t5/Knowledge-Base-Articles/ASIL-decomposition-ISO-26262/ta-p/852405) — accessed 2026-12-26.
4. UN Regulation No. 13-H — Braking of M and N vehicles, Annex 3 (braking tests) / Annex 4 (energy sources) / Annex 6 (ABS) / Annex 9 Part A (ESC) — [UNECE Rev.3 PDF](https://unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2015/R13hr3e_.pdf), [EUR-Lex 2026/502](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF?uri=OJ%3AL_202600502), [EUR-Lex 42025X0003 Table 3](https://eur-lex.europa.eu/eli/reg/2025/3/oj), [public requirement summary](https://www.lovguiden.dk/en/det-offentlige/eur-lex-eu-tidende/2026-04-13-un-regulativ-13-h-eu-krav-til-bremser-i-personbiler-opdateret-i-2026) — accessed 2026-12-26.
5. UN Regulation No. 13-H Amendment 6 — electrical storage / electromechanical actuator endurance test provisions — [unece.org PDF](https://unece.org/sites/default/files/2025-07/R013Hr4am6e.pdf) — accessed 2026-12-26.
6. UN Regulation No. 13-H / WP.29 2026/8/Rev.1 — ADS braking warnings and test activation — [unece.org PDF](https://unece.org/sites/default/files/2026-05/ECE-TRANS-WP.29-2026-8-Rev.1e.pdf) — accessed 2026-12-26.
7. UN Regulation No. 13 — Braking of M, N and O vehicles, Annex 13 ABS test requirements and Annex 21 stability — [EUR-Lex OJ L 257/127](https://eur-lex.europa.eu/LexUriServ/LexUriServ.do?uri=OJ%3AL%3A2010%3A257%3A0001%3A0196%3AEN%3APDF), [UNECE R13 Rev.9](https://unece.org/sites/default/files/2024-03/R013r9e.pdf), [EUR-Lex 2026/746](https://eur-lex.europa.eu/eli/reg/2026/746/oj/eng/pdf) — accessed 2026-12-26.
8. ISO 21448:2022 — Safety of the intended functionality (SOTIF) — [iso.org](https://www.iso.org/standard/77490.html?browse=tc), [ANSI preview PDF](https://webstore.ansi.org/preview-pages/ISO/preview_ISO+21448-2022.pdf), [SAE 2024-01-2643 SOTIF paper](https://saemobilus.sae.org/downloads/articles/2024-01-2643/Full%20Text%20PDF) — accessed 2026-12-26.
9. AUTOSAR — FO E2E Protocol Specification R24-11, CP E2E Library, CP TR Methodology, FO Security Overview (SecOC) — [autosar.org E2E PRS](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf), [CP TR Methodology](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_Methodology.pdf), [CP SWS E2ELibrary](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ELibrary.pdf), [FO Security Overview](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf), [AUTOSAR standards](https://www.autosar.org/standards/) — accessed 2026-12-26.
10. SAE International — fail-operational brake-by-wire architecture, ASIL D 10 FIT target and SDV compute/timing/isolation — [SAE brake whitepaper](https://brx-content.fullsight.org/site/binaries/content/assets/sae-org/content/landing-page/brake-whitepaper/brake_whitepaper.pdf), [SAE 2026-01-0811](https://saemobilus.sae.org/papers/architecting-safety-critical-systems-ai-enabled-software-defined-vehicles-a-compute-timing-isolation-framework-a-brake-system-case-study-2026-01-0811), [SAE 2025-01-8804](https://saemobilus.sae.org/downloads/papers/2025-01-8804/Full%20Text%20PDF), [SAE 2006-01-0923](https://www.sae.org/papers/control-brake-steer-wire-systems-brake-actuator-failure-2006-01-0923) — accessed 2026-12-26.
11. UNECE — UN R155 (CSMS), UN R156 (SUMS) and vehicle regulations portal — [R156 PDF](https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf), [vehicle regulations](https://unece.org/transport/vehicle-regulations) — accessed 2026-12-26.
12. ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering — [iso.org](https://www.iso.org/standard/70918.html) — accessed 2026-12-26.
13. Repository baselines — [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md), [Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md), [master catalogue §3](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md), [D2 architecture detail](../../01c-sdv-zonal-architecture/domains/02-chassis-braking-dynamics.md) — accessed 2026-12-26.
[Frozen research evidence index](../../../research/KNOWLEDGE_INDEX.md)



