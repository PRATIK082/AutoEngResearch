# ECU-BD-DOOR ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-door.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-door.md).

# ECU-BD-DOOR — Door Control ECU (aggregate entry): Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-DOOR` · **Canonical name:** Door Control ECU (aggregate entry) · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `USER-29`, hosted in `ZCU-FL` / `ZCU-FR` / `ZCU-RL` / `ZCU-RR`, `S32K3` SoC class, LIN + CAN FD, ASIL-B *(illustrative pending OEM HARA)*, placement `ZCU` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md).

**Evidence convention.** Every numeric value is either tied to a cited URL in [References](#references) (all accessed 2026-12-26) or explicitly marked *(illustrative)* / *(assumption)*. A published ISO 26262 power-window HARA classifies "avoid unintended closing" at **ASIL A** [Ref 9]; the catalogue ASIL-B allocation is therefore *(illustrative)* pending OEM HARA, and UN R21 / FMVSS 118 / GB 11552 are performance regulations, not ASIL assignments [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-03. All DTC hex codes, NADs, current/torque thresholds and debounce values are *(illustrative)*.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-DOOR` is an **aggregate logical function**, not a single metal box: it resolves into four physical door control units (`ECU-BD-DCM-FL`, `-FR`, `-RL`, `-RR`) with local H-bridges, latch/cinch drivers and anti-pinch loops, coordinated by `ZCU-FL/FR/RL/RR` over CAN FD and by production front-drives-rear LIN topologies [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2 (gap G-02). It owns central-lock/ajar policy, child-lock and crash-unlock distribution, window anti-pinch supervision, and hierarchical UDSonLIN gateway routing.

1. **Boot, normalisation and state reconstruction.** HSM-verified A/B slot selection boots AUTOSAR CP; window position is normalised by top/bottom soft-stop learn, and confirmed lock/child-lock states are reconstructed from CRC-checked double-buffered NVM; invalid NVM defaults to `AJAR_UNKNOWN`, child lock engaged-protective and one-touch-up inhibited *(assumption)*.
2. **Authority and validation.** CAN FD lock, global-close and crash-unlock I-PDUs are checked by SecOC (MAC + freshness via PduR/CSM) and E2EXf (CRC/counter/Data-ID via RTE); comfort authentication never blocks independently E2E-monitored `CrashUnlockReq` from `ECU-CH-SRS` [Ref 5, Ref 6].
3. **Lock and ajar veto policy.** `SWC-DOOR-POLICY` suppresses walk-away locking whenever any latch reports `AJAR` or `AJAR_UNKNOWN`, or an authorised credential is in the cabin; latch switch contradictions are held at "not fully latched" and reported via CAN FD *(trace: `REQ-BODY-DOOR-037`, `REQ-BODY-DOOR-015`)*.
4. **Crash unlock dominance.** On E2E-valid crash signal, unlock every door not child-locked within the calibrated FTTI *(illustrative 500 ms)*, inhibit all closing motion and keep the request latched until confirmation or timeout *(trace: `REQ-BODY-DOOR-028`)*.
5. **Local anti-pinch loop.** `SWC-DOOR-ANTIPINCH` monitors motor current, Hall position and pinch strip inside the ZCU/DCU I/O island; reversal command is issued within ≤100 ms *(assumption)* before squeeze force exceeds 100 N in the 4–200 mm opening zone [Ref 2, Ref 3, Ref 4].
6. **Soft-stop and seal-zone inhibition.** Anti-pinch is armed from 4 mm to 200 mm opening; the final 4 mm below the top seal is excluded from reversal with a learned soft stop [Ref 2, Ref 4].
7. **Hierarchical diagnostic gateway.** `SWC-DOOR-GW-DIAG` routes DoIP/CAN FD UDS to door DCUs and, where a front DCU commands rear/smart-window LIN nodes, acts as diagnostic application gateway to leaf NADs rather than assuming direct ZCU-to-leaf addressing [Ref 7] (gap G-10).
8. **Sleep, wake and update lifecycle.** Latch/handle wake qualifies in the SBC; LIN go-to-sleep (`0x3C`, first byte `0x00`) and µA-class sleep budgets apply [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. A/B OTA updates preserve lock state and RXSWIN compatibility per UN R156 01 series [Ref 10].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-DOOR` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional / local safety island.** Anti-pinch detection-to-reversal ≤100 ms *(assumption)* closes inside the DCU/ZCU I/O island, with H-bridge cut-off ≤20 ms *(assumption)*; no separate ASIL-D ECU is created, but the pinch loop must not depend on `HPC-CENTRAL` [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Four corner DCUs / smart edge nodes own H-bridges, latch/cinch motors and switch matrices; ZCUs provide regional CAN FD and power distribution [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Walk-away policy and digital-key authentication remain with `ECU-BD-PEPS` / `HPC-CENTRAL`; door function executes authenticated commands and holds last safe state on timeout. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** A peer ZCU can take over door policy logic; **I/O failover requires duplicated H-bridges** and is therefore excluded unless a redundant power stage exists [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Production reality / migration exception.** Persistent 2-DCU or 4-DCU supplier binaries and front-drives-rear LIN clusters remain in production; new logic integrates at the ZCU boundary *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL/FR/RL/RR` coordinators plus four physical DCU edge nodes; front DCU may act as LIN commander toward rear DCUs and smart window-lift edge nodes *(catalogue + G-02)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)*; DCU edge silicon integrates CAN FD + LIN transceivers and H-bridges *(assumption)*. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 6]: Application SWCs → RTE → `Com`, `PduR`, `CanIf`, `LinIf`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm` and `Dem`, `NvM`, `WdgM`, `FiM` → MCAL (`Mcu`, `Pwm`, `Adc`, `Dio`, `Gpt`, `Can`, `Lin`). |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian payloads unless a service contract states otherwise), LIN 2.2A / ISO 17987 1–20 kbit/s (19.2 kbit/s typical), 1–8 data bytes, PID parity, enhanced checksum for 2.x signal frames and classic checksum for `0x3C`/`0x3D` diagnostic frames [Ref 5, Ref 7]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load-dump class A or B per vehicle architecture [Ref 11]; QC/T 1210-2024 anti-pinch operating range 9–16 V and −30 °C to +80 °C [Ref 4]. |
| **Quiescent current** | Sourced target <100 µA per 12 V always-on ECU [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01; LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` for wake-capable supply [Ref 12]; latch bounce must not wake the network *(trace: `REQ-BODY-DOOR-037`)*. |
| **Thermal / EMC** | Motor H-bridge I2t thermal model with shutdown and cooldown *(150 °C illustrative)*; ISO 16750-2 excludes EMC, so CISPR 25, ISO 11452 and UN R10 apply separately [Ref 11]. |
| **Safety / security** | Published HARA ASIL A for unintended window closing [Ref 9]; catalogue ASIL-B *(illustrative pending OEM HARA)*; ISO 21448:2022 SOTIF for bump-vs-pinch discrimination; ISO/SAE 21434 TARA for lock command SecOC and `0x27`/`0x29` diagnostic gates [Ref 7, Ref 9]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-DOOR` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | 2 front DCUs; no rear power windows; simplified global-close and child-lock | `SWC-DOOR-ANTIPINCH` instantiates 2 channels; `SWC-DOOR-GW-DIAG` uses 2-NAD table |
| `VAR-PSUV-001` (premium SUV) | 4 DCUs, front-drives-rear LIN, soft-close cinch, mirror and rear child-lock | Full 4-channel anti-pinch and hierarchical ZCU↔DCU↔smart-window diagnostic routing |
| `VAR-CVAN-001` (commercial van) | 24 V code E, reinforced latch/cinch duty, no rear passenger windows, cargo access | 24 V H-bridge qualification; shed order preserves lock state and mechanical release |

### 1.5 Diagram — four-corner zonal and persistent DCU topology

```mermaid
flowchart TD
  BCM["ECU-BD-BCM lock and crash policy"] -->|"CAN FD SecOC and E2E"| ZFL["ZCU-FL door policy"]
  BCM --> ZFR["ZCU-FR door policy"]
  BCM --> ZRL["ZCU-RL door policy"]
  BCM --> ZRR["ZCU-RR door policy"]
  SRS["ECU-CH-SRS CrashUnlockReq"] -->|"Independent E2E top priority"| ZFL
  SRS --> ZFR
  ZFL -->|"CAN FD or LIN 2.2A commander"| DCUFL["ECU-BD-DCM-FL edge DCU"]
  ZFR --> DCUFR["ECU-BD-DCM-FR edge DCU"]
  ZRL --> DCURL["ECU-BD-DCM-RL edge DCU"]
  ZRR --> DCURR["ECU-BD-DCM-RR edge DCU"]
  DCUFL -->|"Front drives rear LIN master"| DCURL
  DCUFR -->|"Front drives rear LIN master"| DCURR
  DCUFL --> WINFL["Smart window lift edge node FL"]
  DCURL --> WINRL["Smart window lift edge node RL"]
  DCUFL --> POL["SWC-DOOR-POLICY"]
  POL --> AP["SWC-DOOR-ANTIPINCH"]
  AP --> HB["Local H-bridge current Hall and pinch strip"]
  HB --> MOT["Window latch and cinch motors"]
  DCUFL --> GW["SWC-DOOR-GW-DIAG"]
  GW --> DEM["Dcm and Dem with hierarchical NAD map"]
  TEST["Authorised tester via DoIP"] --> DEM
```

Traces: `REQ-BODY-DOOR-001`, `REQ-BODY-WIN-002`, `REQ-BODY-DOOR-028`, `REQ-BD-DI-002`.

### 1.6 Diagram — anti-pinch safety loop and power/signal path

```mermaid
flowchart LR
  CMD["WindowCmd and switch matrix"] --> VAL["E2EXf check and position validity"]
  VAL --> ARM["Anti-pinch arm gate 4 to 200 mm"]
  ARM --> DRV["H-bridge PWM and direction"]
  DRV --> MOT["Window motor and linkage"]
  MOT --> SENS["Hall position and shunt current"]
  MOT --> STRIP["Optional pinch strip"]
  SENS --> EST["Force estimation and bump discrimination"]
  STRIP --> EST
  EST --> CMP["Force above 100 N or current slope limit"]
  CMP -->|"Yes"| REV["Reverse command within 100 ms assumption"]
  CMP -->|"No"| SOFT["Top soft-stop at learned 4 mm seal zone"]
  REV --> DRV
  SOFT --> DRV
  EST --> FAULT["Hall stall overcurrent and thermal detector"]
  FAULT --> CUT["Hardware H-bridge cut-off and Dem event"]
  CUT --> DRV
```

Traces: `REQ-BODY-WIN-002`, `REQ-BODY-WIN-006`, `REQ-BODY-WIN-007`; 100 N / 4–200 mm normative [Ref 2, Ref 3, Ref 4], 100 ms *(assumption)*.

---

## 2. Use-Case Catalogue (6 `UC-DOOR-*`)

All timing, current and torque values are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-DOOR-01` | Walk-away locking with ajar veto | All fobs outside cabin, all latches closed, SecOC freshness valid | `SWC-DOOR-POLICY` | QM policy / ASIL A local veto *(illustrative)* | Lock all fully latched doors within 2 s; veto if any `AJAR` or `AJAR_UNKNOWN` | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-015`, `SCN-BODY-DOOR-021` |
| `UC-DOOR-02` | Crash unlock with child-lock protection | E2E-valid `CrashUnlockReq` from `ECU-CH-SRS` | `SWC-DOOR-POLICY` | ASIL A *(catalogue ASIL-B illustrative)* | Unlock non-child-locked doors within 500 ms *(illustrative)*, inhibit closing, no child-lock bypass | `REQ-BODY-DOOR-028`, `REQ-BODY-DOOR-023`, `SCN-BODY-DOOR-026` |
| `UC-DOOR-03` | One-touch-up anti-pinch reversal | Normalised position, anti-pinch armed 4–200 mm, obstacle on test rod | `SWC-DOOR-ANTIPINCH` | ASIL A *(published HARA)* / catalogue ASIL-B *(illustrative)* | Stop and reverse before 100 N, reopen ≥50 mm (UN R21) / ≥125 mm (FMVSS 118) or 200 mm rod clearance | `REQ-BODY-WIN-002`, `SCN-BODY-WIN-002` |
| `UC-DOOR-04` | Global close with authenticated remote hold | Authenticated continuous remote/lock hold ≥2 s *(illustrative)*, all zones normalised | `SWC-DOOR-POLICY`, `SWC-DOOR-ANTIPINCH` | ASIL A *(published HARA)* / catalogue ASIL-B *(illustrative)* | Close all windows/roof with anti-pinch active; abort on release, door open or obstacle; 6 m / 11 m range [Ref 4] | `REQ-BODY-WIN-003`, `SCN-BODY-WIN-003` |
| `UC-DOOR-05` | Stall, low-voltage and LIN timeout degradation | Ice-blocked window, crank dip below 9 V *(illustrative)*, or LIN frame loss >300 ms *(illustrative)* | `SWC-DOOR-ANTIPINCH`, `SWC-DOOR-GW-DIAG` | ASIL A / QM | Cut motor, inhibit auto-up/global close, preserve local manual with anti-pinch, store DTC | `REQ-BODY-WIN-005`, `REQ-BODY-WIN-007`, `REQ-BODY-WIN-010` |
| `UC-DOOR-06` | Hierarchical UDSonLIN gateway to smart window node | Authorised tester targets a DCU or leaf smart-window NAD | `SWC-DOOR-GW-DIAG` | QM / security-critical | ZCU→DCU→leaf `0x3C`/`0x3D` segmented routing; `0x27`/`0x29` gate for actuator control | `REQ-BODY-DOOR-045`, `REQ-BODY-WIN-008`, `REQ-BD-DI-002` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-DOOR-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-DOOR-*`, `REQ-BODY-WIN-*` and `REQ-BD-*` IDs.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DOOR-FN-001` | SYS.1 | On an E2E-valid `CrashUnlockReq`, the door aggregate shall unlock every door that is not child-locked within 500 ms *(illustrative, extendable to 5 s until confirmation)* and shall not command any lock or child-lock action while the crash signal is active. | Post-collision egress without child-lock bypass. | ASIL A *(published HARA)* / catalogue ASIL-B *(illustrative)* | `REQ-BODY-DOOR-028`, `REQ-BODY-DOOR-023`, `SCN-BODY-DOOR-026` | HIL crash fault injection, vehicle egress and child-lock matrix | `UC-DOOR-02` |
| `REQ-DOOR-FN-002` | SWE.1 | Walk-away locking shall be suppressed whenever any latch reports `AJAR` or `AJAR_UNKNOWN` or an authorised credential is in the cabin; central lock shall actuate only fully latched doors and report per-door confirmed state over CAN FD. | Prevent lock-in and lock-on-ajar. | QM / ASIL A local veto *(illustrative)* | `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-015`, `REQ-BODY-DOOR-031`, `SCN-BODY-DOOR-021` | HIL veto matrix with forced `AJAR_UNKNOWN` and bounce injection | `UC-DOOR-01` |
| `REQ-DOOR-FN-003` | SWE.1 | While closing a window in the 4–200 mm opening zone, the controller shall stop and reverse before squeezing force exceeds **100 N** on the normative test rod and reopen to at least initial position, ≥50 mm more open (UN R21 / GB 11552), ≥125 mm more open (FMVSS 118 S5.2) or 200 mm rod clearance; anti-pinch shall not be overridden by child lock. | Prevent crushing and pinching injuries. | ASIL A *(published HARA [Ref 9])* / catalogue ASIL-B *(illustrative)* | `REQ-BODY-WIN-002`, `REQ-BODY-WIN-005`, `SCN-BODY-WIN-002` | Bench pinch-force rig with 10 ± 0.5 N/mm (UN R21) and ≥65 N/mm (FMVSS 118) rods; HIL injection | `UC-DOOR-03`, `UC-DOOR-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DOOR-PT-001` | SYS.2 | Anti-pinch detection-to-reversal command shall complete within ≤100 ms and H-bridge cut-off within ≤20 ms *(assumptions to be validated against 100 N / 4–200 mm traces)*; crash-unlock command issuance ≤50 ms *(illustrative)* with end-to-end egress ≤500 ms *(illustrative)*, independent of `HPC-CENTRAL`. | Close the safety loop inside the ZCU/DCU I/O island. | ASIL A *(published HARA)* / catalogue ASIL-B *(illustrative)* | `REQ-BODY-WIN-002`, `REQ-BODY-DOOR-028`, `HAZ-BD-001` | HIL worst-case latency with Ethernet severed and bench force-trace timing | `UC-DOOR-02`, `UC-DOOR-03` |
| `REQ-DOOR-PT-002` | SWE.2 | `SWC-DOOR-POLICY` shall run in a 10 ms cyclic task, `SWC-DOOR-ANTIPINCH` in a 2 ms task with hardware comparator cut-off, and `SWC-DOOR-GW-DIAG` in a 10 ms task, WCET <= 30 % of each period *(illustrative)*; LIN 2.2A commander runs at 19.2 kbit/s typical [Ref 5]. | Deterministic isolation of pinch and lock tasks. | ASIL A / QM | `REQ-BD-PT-003`, `REQ-BODY-WIN-009` | WCET measurement on target and LIN schedule audit | `UC-DOOR-01`, `UC-DOOR-03` |
| `REQ-DOOR-PT-003` | NFR | Door-aggregate parked current shall target <100 µA per 12 V always-on node *(sourced target)* and LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 12]; latch bounce shall not wake the network (80 ms wake qualification with plausibility, *illustrative*) [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. | Prevent battery discharge from nuisance wakes. | QM / P2 | `REQ-BODY-DOOR-026`, `REQ-BODY-DOOR-037`, `REQ-BD-PT-004` | LV 124 E-19 12 h soak and unplanned-wake counter | `UC-DOOR-01`, `UC-DOOR-05` |

### 3.3 Safety requirements (ISO 26262 / SOTIF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DOOR-SF-001` | HAZ / SYS.1 | Safety Goal: prevent unintended window/roof closing and preserve crash egress and mechanical release under single-point faults. Published power-window HARA yields **ASIL A**; catalogue ASIL-B is *(illustrative)* pending OEM HARA [Ref 9]. | ISO 26262 concept-phase safety goal based on severity, exposure and controllability [Ref 8, Ref 9]. | ASIL A *(published HARA)* / ASIL-B *(illustrative catalogue)* | `HAZ-BD-001`, `REQ-BD-SF-001`, `REQ-BODY-WIN-002` | HARA/FTA/FMEA sign-off and ISO 26262-9 DFA review | `UC-DOOR-02`, `UC-DOOR-03` |
| `REQ-DOOR-SF-002` | SYS.2 | TSR: Hall position and motor current shall use independent plausibility checks, dual-inverted H-bridge enable words and an SBC/hardware cut-off path; safe state = motor off, anti-pinch armed for any permitted closing, latches held mechanically, manual interior/exterior release preserved [Ref 9]. | Detect random and systematic faults; ensure freedom from interference with QM comfort runnables per ISO 26262-9 [Ref 8]. | ASIL A *(published HARA)* / catalogue ASIL-B *(illustrative)* | `REQ-BODY-WIN-007`, `REQ-BODY-DOOR-009`, `REQ-BD-SF-002` | Fault injection on Hall stuck, current sense, dual-word and watchdog | `UC-DOOR-03`, `UC-DOOR-05` |
| `REQ-DOOR-SF-003` | SWE.1 | SSR: absent heartbeat shall **not** assert any closing motion; on Hall/current/LIN fault, one-touch-up and global close shall be inhibited for the affected window while local manual motion with valid anti-pinch remains; ISO 21448:2022 SOTIF shall cover road-bump versus pinch discrimination over −30 °C to +80 °C and 9–16 V [Ref 4]. | Fail-safe rather than fail-dangerous on sensor loss and intended-functionality misclassification. | ASIL A *(published HARA)* / catalogue ASIL-B *(illustrative)* | `REQ-BODY-WIN-007`, `REQ-BODY-WIN-010`, `REQ-BODY-DOOR-009` | Unit fault injection, HIL bump-vs-pinch matrix and cold-chamber bench | `UC-DOOR-03`, `UC-DOOR-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DOOR-SE-001` | SYS.2 | CAN FD lock, child-lock, global-close and crash-unlock command I-PDUs shall be protected by SecOC MAC + freshness value through PduR/CSM and E2EXf via RTE; replay, MAC mismatch or freshness rollback shall be rejected and logged without changing lock state [Ref 6]. | Authenticity and freshness of externally reachable commands. | Security P1 *(assumption)* | `REQ-BODY-DOOR-010`, `REQ-BD-SE-002` | SecOC replay, spoofing and truncated-MAC negative tests | `UC-DOOR-01`, `UC-DOOR-02` |
| `REQ-DOOR-SE-002` | SWE.1 | Protected diagnostic actuator control (`0x2F`) and routines (`0x31`) that move latches or windows shall require `0x27` SecurityAccess or `0x29` Authentication, standstill and a calibrated actuation cap *(illustrative 30 s)* [Ref 7]. | Prevent unauthorised door or window motion via diagnostics. | Security P1 *(assumption)* | `REQ-BODY-DOOR-045`, `REQ-BODY-WIN-010`, `REQ-BD-SE-003` | UDS authentication bypass and speed-interlock test | `UC-DOOR-06` |
| `REQ-DOOR-SE-003` | SWE.2 | ZCU/DCU A/B software updates shall be signature-verified, preserve safe output defaults and mechanical release on rollback, and verify RXSWIN compatibility where type-approval-relevant software changes (UN R156 01 series) [Ref 10]. | Secure update lifecycle and regulatory integrity. | Security P1 *(assumption)* | `REQ-SY-OTA-SEC-003`, `REQ-BD-CF-004` | Signed-rollback test and RXSWIN integrity audit | `UC-DOOR-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DOOR-DI-001` | SYS.2 | The door aggregate shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` at OSI layers 5–7 and `Dem` event/snapshot storage; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative)* [Ref 7]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BODY-DOOR-008`, `REQ-BODY-WIN-008`, `REQ-BD-DI-001` | UDS conformance suite and timing measurement | `UC-DOOR-06` |
| `REQ-DOOR-DI-002` | SWE.2 | Hierarchical gateway shall route UDSonLIN `0x3C` master request / `0x3D` slave response with classic checksum, physical NAD `0x01`–`0x7D`, functional NAD `0x7E` single-frame only, `0x7F` broadcast and `0x00` go-to-sleep; where a front DCU commands rear or smart-window leaf NADs, the ZCU routes to the DCU as diagnostic application gateway [Ref 7] (gap G-10). | Reach DCUs and smart edge nodes without frame collision. | QM / P1 | `REQ-BODY-WIN-009`, `REQ-BD-DI-002` | ZCU↔DCU↔leaf segmentation, NAD collision and starvation tests | `UC-DOOR-06` |
| `REQ-DOOR-DI-003` | SWE.3 | DTCs shall store battery voltage, motor current, Hall position, estimated pinch force, latch switch bitmap, temperature and SecOC/E2E failure counters; `0x31` RoutineControl shall cover window normalisation and pinch self-test with checksummed NVM result *(DTC hex codes illustrative)* [Ref 7]. | Traceable diagnosis, EOL normalisation and nuisance-reversal analysis. | QM / P2 | `REQ-BODY-DOOR-008`, `REQ-BODY-WIN-008` | Fault injection plus `0x19` snapshot readback | `UC-DOOR-03`, `UC-DOOR-05` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DOOR-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent DCU/window channels at a configuration gate; invalid CRC defaults to one-touch-up and global close inhibited with mechanical release retained. | One binary across variants with deterministic safe fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BODY-WIN-010` | Variant matrix test and NVM CRC corruption test | `UC-DOOR-01`, `UC-DOOR-04` |
| `REQ-DOOR-CF-002` | SWE.2 | LDF, NAD tables, schedule tables, pinch force/current thresholds and soft-stop learn data shall be generated from the canonical D4 topology with unique NAD per responder and CRC-protected calibration sets [Ref 5, Ref 7]. | Avoid frame collision and calibration drift. | ASIL A *(published HARA)* / QM | `REQ-BD-CF-002`, `REQ-BODY-WIN-009` | LDF static audit and bus schedule timing trace | `UC-DOOR-03`, `UC-DOOR-06` |
| `REQ-DOOR-CF-003` | SWE.3 | Market coding shall select UN R21 / GB 11552 versus FMVSS 118 reversal travel and telltale policy by data without forking safety mechanism source code; `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 2, Ref 3, Ref 4, Ref 11]. | Regulatory compliance by configuration. | QM / ASIL A *(published HARA)* | `REQ-BD-CF-003`, `REQ-BODY-WIN-002` | Market-coding regression and reversal-travel witness | `UC-DOOR-03` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DOOR-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, `E2EXf` via RTE and SecOC MAC + freshness on lock, crash-unlock and global-close commands [Ref 6]. | Interoperable, tamper-evident zone communication. | ASIL A *(published HARA)* / QM | `REQ-BD-IF-001`, `REQ-BODY-DOOR-010` | Bus trace with CRC/counter/MAC fault injection | `UC-DOOR-01`, `UC-DOOR-02` |
| `REQ-DOOR-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity, enhanced checksum for 2.x responders, classic checksum for `0x3C`/`0x3D`, and a payload counter on window/latch frames *(illustrative)* [Ref 5, Ref 7]. | Detect corrupted or stale motion and latch data. | ASIL A *(published HARA)* / QM | `REQ-BD-IF-003`, `REQ-BODY-WIN-009` | LIN conformance and checksum/counter fault injection | `UC-DOOR-03`, `UC-DOOR-06` |
| `REQ-DOOR-IF-003` | SWE.1 | `DDM_LockCmd`, `DDM_DoorStatus`, `WinCmd` and `ChildLockState` over SOME/IP/SD or CAN FD shall carry a sequence counter; timeout *(illustrative 300 ms CAN FD, 300 ms LIN; SD TTL 3 s assumption)* shall abort remote/one-touch closing while retaining local manual with anti-pinch [Ref 6]. | Safe degradation on service loss. | ASIL A *(published HARA)* / QM | `REQ-BD-IF-002`, `REQ-BD-IF-004`, `REQ-BODY-WIN-009` | Network fault injection and E2E status check | `UC-DOOR-02`, `UC-DOOR-05` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DOOR-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load-dump class A or B per vehicle architecture; 24 V variant uses code E 10–32 V [Ref 11]. | Electrical stress survival without unsafe powered motion. | ASIL A *(published HARA)* / QM | `REQ-BODY-DOOR-009`, `REQ-BODY-WIN-010`, `REQ-BD-EN-001` | ISO 16750-2 lab qualification and functional status check | `UC-DOOR-05` |
| `REQ-DOOR-EN-002` | HWE | Anti-pinch and H-bridge shall be qualified over QC/T 1210-2024 9–16 V and −30 °C to +80 °C with road-bump discrimination [Ref 4]; LV 124 E-01..E-23 electrical tests apply [Ref 12]; EMC qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 11]. | Correct split of electrical, climatic and EMC test scopes. | QM / P1 | `REQ-BD-EN-002`, `REQ-BODY-WIN-007` | Climate chamber, LV 124 and EMC test reports | `UC-DOOR-03`, `UC-DOOR-05` |
| `REQ-DOOR-EN-003` | HWE | H-bridge and motor shall detect stall/overcurrent within 1 s *(illustrative)*, withstand a 15 s stall and 120 s dry wiping-equivalent motor duty, apply I2t thermal derate and cooldown *(150 °C shutdown illustrative)*, and cut motor current on hard short [Ref 4]. | Prevent motor/fire damage and preserve mechanical access. | QM / P1 | `REQ-BODY-WIN-006`, `REQ-BODY-WIN-007`, `REQ-BD-EN-003` | Locked-rotor bench, thermal chamber and HIL current injection | `UC-DOOR-05` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-DOOR-001` | Door-aggregate domain intent: central lock, ajar veto, crash egress, anti-pinch, child lock, µA sleep and hierarchical diagnostics across `VAR-*` | `ATP-DOOR-001` (Acceptance Test Plan) | Vehicle-level access, egress and anti-pinch regulatory acceptance | `REQ-DOOR-FN-001`..`003`, `REQ-BODY-DOOR-014` | **Status**: Approved |
| `SYS.1` | `SYS1-DOOR-001` | Vehicle functional and safety goals: 2 s walk-away *(illustrative)*, 500 ms crash egress *(illustrative)*, ≤100 N pinch before reversal [Ref 2, Ref 3], reversal travel [Ref 2, Ref 4] | `ATP-DOOR-002` (Vehicle Acceptance) | HARA/SOTIF validation, pinch-force rig witness, UN R21 / GB 11552 / FMVSS 118 tests | `REQ-DOOR-SF-001`, `REQ-DOOR-FN-003`, `REQ-BODY-WIN-002` | **Status**: Approved |
| `SYS.2` | `SYS2-DOOR-001` | Allocation to four ZCU coordinators + four persistent DCUs, CAN FD + private LIN, TSRs, FTTI ≤100 ms *(assumption)*, SecOC/E2EXf, G2 + G1 + G5 gates | `STP-DOOR-001` (System Test Plan) | HIL network fault injection, ZCU↔DCU↔leaf gateway, crank dips, failover limits | `REQ-DOOR-PT-001`, `REQ-DOOR-SF-002`, `REQ-DOOR-IF-001` | **Status**: Approved |
| `HAZ` | `HAZ-DOOR-001` | HARA / FTA / FMEA + ISO 21448:2022 SOTIF for unintended closing, pinch detection blind spots, latch contradiction and crash unlock | `ATP-DOOR-003` (Safety/SOTIF Acceptance) | Confirm published ASIL A vs catalogue ASIL-B, DFA and FFI evidence | `REQ-DOOR-SF-001`..`003`, `HAZ-BD-001` | **Status**: Approved |
| `HWE` | `HWE-DOOR-001` | Local H-bridges, Hall/current/pinch-strip acquisition, SBC/watchdog hardware cut-off, ISO 16750-2 / LV 124 / QC/T 1210-2024 | `STP-DOOR-002` (Hardware Integration Test) | Bench locked-rotor, short circuit, thermal, E-19/E-22, cold chamber | `REQ-DOOR-EN-001`..`003`, `REQ-BODY-WIN-007` | **Status**: Approved |
| `SWE.1` | `SWE1-DOOR-001` | Software safety/security requirements: dual-inverted H-bridge enables, E2E/SecOC rejection, crash dominance, anti-pinch arm gate, shed/fault inhibit, Dem reporting | `ITP-DOOR-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, pinch and diagnostic negative tests | `REQ-DOOR-SF-003`, `REQ-DOOR-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-DOOR-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 2/10 ms runnable scheduling, BSW `Com`/`PduR`/`SecOC`/`E2EXf`/`Dcm`/`Dem`/`NvM`/`LinTp` mapping [Ref 6] | `ITP-DOOR-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-DOOR-PT-002`, `REQ-DOOR-DI-002`, `REQ-DOOR-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-DOOR-001` | Module/detailed design: per-SWC state machines, force estimation, latch plausibility, bounded loops, error return codes | `UTP-DOOR-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-DOOR-DI-003`, `REQ-DOOR-CF-003`, `REQ-DOOR-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-DOOR-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `UTP-DOOR-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-DOOR-SF-002`, `REQ-DOOR-SE-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-DOOR-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-DOOR-001`/`002`, `HAZ-DOOR-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-DOOR-001`, `STP-DOOR-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-DOOR-001` | HARA / FTA / SOTIF for anti-pinch, latch, crash egress | Feeds `SYS1-DOOR-001` Safety Goal and `SYS2-DOOR-001` TSR | ISO 26262 / ISO 21448 review | **Status**: Approved |
| `ARCH-DOOR-001`, `ITP-DOOR-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-DOOR-001`, `UTP-DOOR-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-DOOR-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HAZ` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

**Implements**: `REQ-DOOR-FN-003` → `HAZ-DOOR-001` → `SYS2-DOOR-001` → `SWE1-DOOR-001` → `SWC-DOOR-ANTIPINCH` → `UTP-DOOR-001`, verified by `ATP-DOOR-002` pinch-force rig witness. **Implements**: `REQ-DOOR-DI-002` → `SWC-DOOR-GW-DIAG` → `ITP-DOOR-002` hierarchical UDSonLIN test.

### 4.3 Diagram — global operating-mode state machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE_QUALIFY" as WAKE_QUALIFY
  state "LOCK_POLICY" as LOCK_POLICY
  state "CRASH_UNLOCK" as CRASH_UNLOCK
  state "WINDOW_CLOSING" as WINDOW_CLOSING
  state "ANTIPINCH_REVERSE" as ANTIPINCH_REVERSE
  state "DEGRADED_LV" as DEGRADED_LV
  state "DIAG_GATEWAY" as DIAG_GATEWAY
  state "SAFE_MECHANICAL" as SAFE_MECHANICAL
  [*] --> SLEEP
  SLEEP --> WAKE_QUALIFY: "Handle or latch or LIN pulse or CAN wake"
  WAKE_QUALIFY --> LOCK_POLICY: "E2E CRC counter Data-ID OK"
  WAKE_QUALIFY --> SAFE_MECHANICAL: "NVM CRC invalid or supply out of range"
  LOCK_POLICY --> CRASH_UNLOCK: "E2E valid CrashUnlockReq top priority"
  CRASH_UNLOCK --> LOCK_POLICY: "Crash cleared and latch confirmations"
  LOCK_POLICY --> WINDOW_CLOSING: "Authenticated one-touch or global close"
  WINDOW_CLOSING --> ANTIPINCH_REVERSE: "Pinch force limit or Hall stall"
  ANTIPINCH_REVERSE --> LOCK_POLICY: "Reversal travel achieved"
  WINDOW_CLOSING --> DEGRADED_LV: "Supply below validity or LIN timeout"
  DEGRADED_LV --> SAFE_MECHANICAL: "Motor off, auto-up and global close inhibited"
  DEGRADED_LV --> LOCK_POLICY: "Supply valid and new request"
  LOCK_POLICY --> DIAG_GATEWAY: "0x27 or 0x29 session and standstill"
  DIAG_GATEWAY --> SAFE_MECHANICAL: "Session timeout or authentication failure"
  LOCK_POLICY --> SLEEP: "No requests and LIN go-to-sleep"
```

Traces: `REQ-DOOR-FN-001`..`003`, `REQ-DOOR-SF-003`, `REQ-BODY-WIN-010`.

### 4.4 Diagram — global crash-unlock, anti-pinch and UDSonLIN interaction

```mermaid
sequenceDiagram
  participant "ECU-CH-SRS" as SRS
  participant "ECU-BD-BCM" as BCM
  participant "SWC-DOOR-POLICY" as POL
  participant "SWC-DOOR-ANTIPINCH" as AP
  participant "SWC-DOOR-GW-DIAG" as GW
  participant "DCU and Smart Window" as DCU
  participant "Dem and Dcm" as DEM
  BCM->>POL: "WalkAwayLockReq CAN FD with SecOC"
  POL->>DCU: "LockPolicy LIN frames with counter, ajar veto applied"
  SRS->>POL: "CrashUnlockReq with independent E2E"
  POL->>DCU: "Unlock non-child-locked doors, inhibit closing"
  POL->>AP: "Inhibit all closing motion"
  AP->>DCU: "WindowCmd one-touch up"
  DCU-->>AP: "Current and Hall position"
  AP->>DCU: "Reverse motor within 100 ms assumption"
  AP->>DEM: "Dem_SetEventStatus anti-pinch reversal with snapshot"
  GW->>DCU: "UDSonLIN 0x3C routed via DCU to leaf NAD"
  DCU-->>GW: "0x3D positive response"
  GW->>DEM: "Diagnostic log and security event"
```

Traces: `REQ-BODY-DOOR-028`, `REQ-BODY-WIN-002`, `REQ-BODY-DOOR-045`, `REQ-DOOR-DI-002`.

---

## 5. Per-SWC Design (3 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|
| `SWC-DOOR-POLICY` | `SWC-BD-DOOR-POLICY`, `SWC-BD-AJAR-VETO`, `SWC-BD-CHILDLOCK` | ASIL A *(published HARA)* / catalogue ASIL-B | Central lock/ajar veto, child-lock, crash-unlock dominance, global-close coordination |
| `SWC-DOOR-ANTIPINCH` | `SWC-BD-DCM-WIN` pinch partition | ASIL A *(published HARA [Ref 9])* / catalogue ASIL-B | Window force/current/Hall anti-pinch reversal, soft-stop, stall and thermal protection |
| `SWC-DOOR-GW-DIAG` | `SWC-BD-DIAG` + DCU gateway partition | QM / security-critical | ZCU↔DCU↔smart-window UDSonLIN gateway, SecOC/E2E status aggregation, DTC/Dem |

---

### 5.1 `SWC-DOOR-POLICY` — Central Lock, Ajar Veto and Crash Unlock

**Responsibility.** Arbitrate lock/unlock, child-lock and crash-unlock requests with fixed priority, enforce ajar/key-in-cabin veto and latch plausibility, and distribute confirmed status over CAN FD [Ref 2, Ref 3].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  IN1["WalkAwayLockReq and LockCmd"] --> SEC["SecOC MAC and E2EXf check"]
  IN2["ECU-CH-SRS CrashUnlockReq"] --> E2EC["Independent E2E monitor"]
  IN3["Latch half full ratchet and child-lock switches"] --> PL["Latch debounce and plausibility"]
  SEC --> ARB["Fixed priority arbiter"]
  E2EC --> ARB
  PL --> ARB
  NVM["Double-buffered NVM lock and child-lock state"] --> ARB
  ARB --> LOCK["Lock and unlock command publisher"]
  ARB --> CHILD["Child-lock protective state"]
  ARB --> VETO["Ajar and cabin-credential veto"]
  LOCK --> GW["To SWC-DOOR-GW-DIAG and DCUs"]
  CHILD --> GW
  VETO --> DEM["Dem and security event log"]
```

Traces: `REQ-DOOR-FN-001`, `REQ-DOOR-FN-002`, `REQ-DOOR-SF-003`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms runnable entry"] --> SUPPLY["Supply within 9 to 16 V and NVM CRC valid"]
  SUPPLY -->|"No"| SAFE["De-energise motors, hold mechanical latches, Dem event"]
  SUPPLY -->|"Yes"| CRASH["E2E valid CrashUnlockReq"]
  CRASH -->|"Yes"| UNLOCK["Bypass comfort auth, unlock non-child-locked doors"]
  CRASH -->|"No"| LATCH["Latch plausibility OK"]
  LATCH -->|"No"| UNKNOWN["Hold AJAR_UNKNOWN, suppress auto-lock, Dem event"]
  LATCH -->|"Yes"| VETO["Ajar or key in cabin or AJAR_UNKNOWN"]
  VETO -->|"Yes"| HOLD["Inhibit walk-away lock, keep doors unlocked"]
  VETO -->|"No"| E2E["SecOC MAC freshness and E2E OK"]
  E2E -->|"No"| SAFE
  E2E -->|"Yes"| CHILD["Child-lock feedback matches command"]
  CHILD -->|"No"| PROTECT["Fail protective child-lock state, exterior handle retained"]
  CHILD -->|"Yes"| EXEC["Execute lock or unlock and publish confirmed state"]
  UNLOCK --> PUBLISH["Publish DoorStatus and Dem snapshot"]
  EXEC --> PUBLISH
```

Traces: `REQ-BODY-DOOR-015`, `REQ-BODY-DOOR-028`, `REQ-BODY-DOOR-037`; supply window *(illustrative)*.

#### 5.1.3 Interaction sequence (crash unlock overriding walk-away)

```mermaid
sequenceDiagram
  participant "ECU-BD-PEPS" as PEPS
  participant "ECU-BD-BCM" as BCM
  participant "ECU-CH-SRS" as SRS
  participant "SWC-DOOR-POLICY" as POL
  participant "DCU FL to RR" as DCU
  participant "Dem" as DEM
  PEPS->>BCM: "WalkAwayLockReq with key outside zone"
  BCM->>POL: "LockCmd CAN FD with SecOC and E2E"
  POL->>DCU: "Latch state check before lock"
  SRS->>POL: "CrashUnlockReq independent E2E top priority"
  POL->>DCU: "Unlock non-child-locked doors, inhibit closing"
  DCU-->>POL: "Confirmed unlock status and child-lock echo"
  POL->>DEM: "Dem_SetEventStatus crash unlock with voltage snapshot"
  POL-->>BCM: "DoorStatus unlocked and auto-lock inhibited"
```

Traces: `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-028`, `REQ-BODY-DOOR-023`.

#### 5.1.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `WalkAwayLockReq`, `LockCmd`, `CrashUnlockReq`, `KeyZoneStatus`, latch half/full/ratchet/child-lock switches, NVM lock/armed state, SecOC/E2E status. |
| **Outputs** | `DDM_LockCmd`, `ChildLockState`, `DoorStatus`, `AjarVeto`, crash-unlock override, Dem events. |
| **Scheduling** | 10 ms cyclic runnable in ASIL A *(published HARA)* partition; immediate E2E crash interrupt path; WCET <= 30 % of period *(illustrative)* [Ref 8, Ref 9]. |
| **Calibration** | Latch debounce 20–50 ms and 80 ms wake qualification with plausibility *(illustrative)*, walk-away 2 s *(canonical)*, crash unlock 500 ms *(illustrative)*, ajar warning 200 ms *(canonical)*, child-lock feedback mismatch 500 ms *(illustrative)*. |
| **Failure modes / DTC / UDS** | Latch plausibility `B2210-01` *(illustrative)*; lock actuator stall `B2210-02` *(illustrative)*; child-lock mismatch `B2210-03` *(illustrative)*; crash signal lost `U0100` *(illustrative)*; SecOC replay `U0100` *(illustrative)*; `0x19`, `0x14`, `0x2F` under `0x27`/`0x29` [Ref 7]. |

---

### 5.2 `SWC-DOOR-ANTIPINCH` — Window Anti-Pinch and Motor Protection

**Responsibility.** Enforce the ≤100 N pinch limit in the 4–200 mm opening zone using current, Hall and optional pinch-strip inputs, command reversal before force is exceeded, execute learned top/bottom soft stops, and inhibit unprotected closing on any sensor or supply fault [Ref 2, Ref 3, Ref 4, Ref 9].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  CMD["WinCmd one-touch manual or global close"] --> ARM["Permission and anti-pinch arm gate"]
  POS["Hall position and normalisation"] --> ARM
  CUR["Shunt motor current"] --> EST["Force and slope estimator"]
  STRIP["Pinch strip pressure input"] --> EST
  SUP["Supply voltage and I2t thermal model"] --> ARM
  ARM --> DRV["H-bridge direction and PWM"]
  EST --> CMP["Pinch threshold with bump discrimination"]
  CMP -->|"Pinch detected"| REV["Reverse command and travel counter"]
  CMP -->|"No pinch"| SOFT["Soft-stop at 4 mm seal zone"]
  REV --> DRV
  SOFT --> DRV
  DRV --> MOT["Window motor and regulator"]
  EST --> CUT["Hardware cut-off and Dem reporter"]
  CUT --> DRV
```

Traces: `REQ-DOOR-FN-003`, `REQ-DOOR-SF-002`, `REQ-DOOR-SF-003`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["2 ms anti-pinch runnable"] --> NORM["Position normalised and supply in 9 to 16 V"]
  NORM -->|"No"| SAFE["Motor off, inhibit auto-up and global close, Dem event"]
  NORM -->|"Yes"| HALL["Hall edges and current sense plausible"]
  HALL -->|"No"| SAFE
  HALL -->|"Yes"| ZONE["Opening in 4 to 200 mm anti-pinch zone"]
  ZONE -->|"No"| SOFT["Top or bottom learned soft-stop, motor off"]
  ZONE -->|"Yes"| FORCE["Estimated force above calibrated 100 N margin"]
  FORCE -->|"Yes"| REV["H-bridge reverse within 100 ms assumption"]
  FORCE -->|"No"| STALL["Current over stall limit or Hall no-progress"]
  STALL -->|"Yes"| CUT["Cut motor, reverse retry once, then latch fault"]
  STALL -->|"No"| DRIVE["Continue closing with dual-inverted enable"]
  REV --> TRAVEL["Confirm reversal travel 50 or 125 mm or 200 mm rod clearance"]
  DRIVE --> END["Publish WindowStatus to POLICY and DIAG"]
  SOFT --> END
  CUT --> END
```

Traces: `REQ-BODY-WIN-002`, `REQ-BODY-WIN-005`, `REQ-BODY-WIN-007`, `REQ-BODY-WIN-010`; 100 N / 4–200 mm normative [Ref 2, Ref 3, Ref 4], timing *(assumption)*.

#### 5.2.3 Interaction sequence (obstacle reversal and fault latch)

```mermaid
sequenceDiagram
  participant "SWC-DOOR-POLICY" as POL
  participant "SWC-DOOR-ANTIPINCH" as AP
  participant "Hall Current and Pinch Strip" as HW
  participant "Dem" as DEM
  participant "SWC-DOOR-GW-DIAG" as GW
  POL->>AP: "WinCmd one-touch up with E2E counter"
  AP->>HW: "Dual-inverted H-bridge enable and PWM"
  HW-->>AP: "Hall edges and motor current"
  HW-->>AP: "Pinch-strip or current-slope threshold crossed"
  AP->>HW: "Reverse H-bridge within 100 ms assumption"
  HW-->>AP: "Hall confirms 50 mm reopening"
  AP->>DEM: "Dem_SetEventStatus anti-pinch reversal with force snapshot"
  AP-->>POL: "WindowStatus reversed and auto-up armed"
  GW->>DEM: "UDS 0x19 snapshot readback and 0x14 clear"
```

Traces: `REQ-BODY-WIN-002`, `REQ-BODY-WIN-008`, `SCN-BODY-WIN-002`.

#### 5.2.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `WinCmd`, `GlobalCloseActive`, `ChildLockState`, Hall position/edges, shunt current, pinch-strip signal, supply voltage, temperature, NVM normalisation/top-stop learn. |
| **Outputs** | `WindowStatus`, `PinchEvent`, `ReversalTravel`, H-bridge PWM/direction, dual-inverted enable word, Dem events. |
| **Scheduling** | 2 ms cyclic runnable in ASIL A *(published HARA)* partition; hardware comparator current cut-off independent of MCU software; WCET <= 30 % of period *(illustrative)* [Ref 8, Ref 9]. |
| **Calibration** | Force/current threshold calibrated against 100 N / 4–200 mm rod tests, road-bump discrimination over −30 °C to +80 °C and 9–16 V [Ref 4], reversal travel ≥50 mm (UN R21 / GB 11552) / ≥125 mm (FMVSS 118 S5.2) / 200 mm rod clearance, 4 mm seal soft stop, I2t thermal model *(150 °C illustrative)*. |
| **Failure modes / DTC / UDS** | Pinch reversal event `B2210-04` *(illustrative)*; Hall fault `B2210-05` *(illustrative)*; motor open/short `B2210-06` *(illustrative)*; thermal inhibit `B2210-07` *(illustrative)*; normalisation required `B2210-08` *(illustrative)*; `0x19`, `0x14`, `0x31` normalisation routine [Ref 7]. |

---

### 5.3 `SWC-DOOR-GW-DIAG` — Hierarchical UDSonLIN Gateway and Diagnostics

**Responsibility.** Route DoIP/CAN FD diagnostic requests through the ZCU to door DCUs and leaf smart-window NADs, enforce `0x27` SecurityAccess / `0x29` Authentication on actuator control, and aggregate Dem evidence and security events [Ref 7] (gap G-10).

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  TEST["Authorised tester via DoIP or CAN FD"] --> DCM["Dcm UDS L5 to L7"]
  DCM --> SEC["0x27 SecurityAccess or 0x29 Authentication"]
  SEC --> ROUTE["Hierarchical NAD routing table"]
  ROUTE --> ZLIN["ZCU LIN commander and DCU CAN FD link"]
  ZLIN --> DCU["Door DCU as LIN master to leaf nodes"]
  DCU --> LEAF["Smart window and latch edge nodes"]
  ZLIN --> SUP["Schedule starvation and NAD collision watchdog"]
  SUP --> DEM["Dem DTC and snapshot"]
  DCM --> DEM
  DEM --> LOG["Security event forwarding to ECU-SY-SEC"]
```

Traces: `REQ-DOOR-DI-001`..`003`, `REQ-DOOR-SE-002`, `REQ-BD-DI-002`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms gateway runnable"] --> SESS["Diagnostic session and 0x3E alive"]
  SESS -->|"Yes"| AUTH["0x27 or 0x29 level sufficient for service"]
  AUTH -->|"No"| DENY["NRC 0x33 or 0x34, log security event, no motion"]
  AUTH -->|"Yes"| STAND["Standstill below 5 km/h and 30 s cap"]
  STAND -->|"No"| DENY
  STAND -->|"Yes"| NAD["Resolve ZCU DCU or leaf NAD uniquely"]
  NAD -->|"Collision or unknown"| FAULT["Reject request, latch NAD DTC, hold safe state"]
  NAD -->|"Unique"| SEG["Segment UDSonLIN 0x3C and await 0x3D"]
  SEG --> TIMEOUT["Response within P2 and schedule slot"]
  TIMEOUT -->|"No"| FAULT
  TIMEOUT -->|"Yes"| PUBLISH["Return response and update Dem healing counters"]
  SESS -->|"No"| WATCH["LIN schedule starvation watchdog"]
  WATCH -->|"Starved"| FAULT
  WATCH -->|"Healthy"| PUBLISH
```

Traces: `REQ-DOOR-DI-002`, `REQ-DOOR-SE-002`, `REQ-BODY-DOOR-045`.

#### 5.3.3 Interaction sequence (ZCU to DCU to smart window leaf NAD)

```mermaid
sequenceDiagram
  participant "Authorised Tester" as TST
  participant "Dcm and Dem" as DCM
  participant "SWC-DOOR-GW-DIAG" as GW
  participant "Door DCU FL" as DCU
  participant "Smart Window Node" as LEAF
  TST->>DCM: "UDS 0x27 SecurityAccess and 0x22 DID request for leaf NAD"
  DCM->>GW: "Authenticated routed request and target NAD"
  GW->>DCU: "0x3C master request segment with target leaf NAD"
  DCU->>LEAF: "Forwarded 0x3C segment on private LIN"
  LEAF-->>DCU: "0x3D slave response"
  DCU-->>GW: "0x3D gateway response with classic checksum"
  GW-->>DCM: "Aggregated positive response"
  DCM-->>TST: "UDS 0x22 DID data"
  GW->>DCM: "Dem event on schedule starvation or NAD collision"
```

Traces: `REQ-BODY-DOOR-045`, `REQ-BODY-WIN-008`, `REQ-DOOR-DI-002`; `0x3C` go-to-sleep uses first data byte `0x00` [Ref 7].

#### 5.3.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | UDS requests via DoIP/CAN FD, `0x3D` LIN responses from DCUs and leaf nodes, NAD table, E2E/SecOC status flags, Dem event status. |
| **Outputs** | `0x3C` LIN diagnostic frames, CAN FD routed responses, Dem events/snapshots, security event records, `UDSGatewayStatus`. |
| **Scheduling** | 10 ms cyclic supervision; `CanTp`/`LinTp` segmentation and 150 ms LIN frame timeout *(illustrative)*; Dcm P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 7]. |
| **Calibration** | NAD table (`0x01`–`0x7D` physical, `0x7E` functional single-frame, `0x7F` broadcast, `0x00` go-to-sleep), hierarchical route map, starvation timeout, healing cycles *(illustrative 40)*, diagnostic motion cap *(illustrative 30 s)* [Ref 7]. |
| **Failure modes / DTC / UDS** | LIN timeout `U0140` *(illustrative)*; NAD collision `B2210-09` *(illustrative)*; gateway starvation `B2210-10` *(illustrative)*; unauthenticated override `U0100` *(illustrative)*; `0x19`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x14` [Ref 7]. |

---

### 5.4 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define DOOR_ENABLE_OK        UINT16_C(0xA55Cu)
#define DOOR_ENABLE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  hall_valid;
    uint8_t  current_valid;
} Door_SafetyEnableType;

static Door_SafetyEnableType g_door_enable = {
    DOOR_ENABLE_OK, DOOR_ENABLE_INVERSE, 0u, 0u, 0u, 0u
};

uint8_t Door_IsSafeEnableValid(const Door_SafetyEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == DOOR_ENABLE_OK) &&
        (p->inverse == DOOR_ENABLE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->hall_valid == 1u) && (p->current_valid == 1u)) {
        ret = 1u;
    }
    return ret;
}
/* On any failed E2E/SecOC check or Hall/current plausibility fault:
   never assert the dual-inverted H-bridge enable, call Dem_SetEventStatus,
   inhibit one-touch-up and global close, keep manual release intact. */
```

Traces: `REQ-DOOR-SF-002`, `REQ-DOOR-SF-003`, `REQ-DOOR-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Latch plausibility contradiction / bounce | Half/full/ratchet debounce and plausibility | Hold `AJAR_UNKNOWN`, suppress auto-lock | `B2210-01`, `U0140` | `0x19` snapshot | `REQ-BODY-DOOR-037` |
| Window pinch / obstacle | Current slope, Hall and pinch strip | Reverse within ≤100 ms *(assumption)*, ≥50/125 mm reopening | `B2210-04` | `0x19`, `0x31` normalisation | `REQ-DOOR-FN-003` |
| Hall stuck / motor open or short | Independent Hall-current plausibility and HSD sense | Motor off, inhibit auto-up and global close | `B2210-05`, `B2210-06` | `0x19`, `0x14` | `REQ-DOOR-SF-003` |
| Thermal overload / stall | I2t model and locked-rotor detector | Cut H-bridge, cooldown before retry | `B2210-07`, `B2210-02` | `0x22` temperature DID | `REQ-DOOR-EN-003` |
| Crash signal missing heartbeat | Independent E2E monitor | **No** spurious unlock; unlock only on valid message | `U0100` | `0x19` | `REQ-DOOR-SF-003` |
| SecOC replay / E2E mismatch | Freshness counter + MAC / RTE E2EXf | Reject PDU, hold last safe state, log event | `U0100` | `0x19`, `0x27` gate for writes | `REQ-DOOR-SE-001` |
| Hierarchical UDSonLIN NAD collision | Commander schedule and NAD watchdog | Reject request, hold latches, `LIMP_GW` | `B2210-09`, `B2210-10` | UDSonLIN `0x3C`/`0x3D`, `0x19` | `REQ-DOOR-DI-002` |

---

## Reality Cross-Check

- **Aggregate ID vs persistent metal DCUs (G-02).** The catalogue lists `ECU-BD-DOOR` as one aggregate entry, but production 2-DCU / 4-DCU and front-drives-rear topologies persist, with smart window-lift edge nodes owning local MCU and anti-pinch; centralised single-BCU door wiring is losing favour in premium segments [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. ZCU-to-DCU is often CAN FD, and a front DCU can itself be LIN master toward rear DCUs or leaf window nodes. Treating all four door functions as pure ZCU software partitions is incorrect.
- **Published ASIL A power-window HARA (G-03).** A public ISO 26262 case study classifies "avoid unintended closing" of a power window at **ASIL A**, with CRC + counter on CAN requests reported at 99 % diagnostic coverage [Ref 9]; UN R21 / GB 11552 / FMVSS 118 are performance regulations, not ASIL allocations. The 01c blanket ASIL-B remains *(illustrative)* pending OEM HARA; this dossier carries the ASIL A published finding explicitly and marks the final class open.
- **Regulatory reversal travel and scope.** UN R21 para 5.8.3.1 and GB 11552 para 4.8.3.1 require reversal before 100 N in a 4–200 mm opening and ≥200 mm rod clearance, initial position or ≥50 mm more open [Ref 2, Ref 3]; FMVSS 118 S5.1/S5.2 stops and reverses before 100 N on the specified test rods and opens to initial position, ≥125 mm more open or 200 mm rod clearance [Ref 4]; FMVSS 118 explicitly does **not** apply to power liftgates [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-04.
- **SOTIF and bump-vs-pinch.** QC/T 1210-2024 requires road-bump versus pinch discrimination across 9–16 V and −30 °C to +80 °C [Ref 4]; ISO 21448:2022 covers intended-functionality misclassification even when ISO 26262 ASIL analysis is satisfied [Ref 8].
- **Hierarchical UDSonLIN gateway (G-10).** ISO 14229-7 defines `0x3C` master request / `0x3D` slave response, classic checksum for diagnostic frames, and NAD `0x00` go-to-sleep, `0x01`–`0x7D` physical, `0x7E` functional single-frame, `0x7F` broadcast; where a DCU owns leaf LIN nodes the ZCU must gateway DoIP/UDS to the DCU, not directly to every leaf NAD [Ref 7].
- **AUTOSAR mechanism precision and UDS correction.** E2EXf is RTE-invoked and its return code must be evaluated by the SWC; SecOC integrates at PduR with CSM/Freshness Manager; Dcm is OSI layers 5–7 [Ref 6]. `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI) in ISO 14229-1:2026 — correcting the 01c D4 label [Ref 7].
- **Failover honesty (G-11).** Adjacent ZCUs cannot host-swap powered DCU H-bridges at runtime without duplicated power stages; logic failover is possible, I/O failover is not. Crash unlock and mechanical interior/exterior release must remain provable under ZCU reset and supply loss [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11.
- **Electrical scope.** ISO 16750-2:2023 excludes EMC [Ref 11]; LV 124 Part I covers 12 V electrical tests but is not an EMC standard [Ref 12]; 24 V `VAR-CVAN-001` code E limits cannot be inferred from 12 V qualification.
- **Open calibration ledger.** OEM HARA to confirm ASIL A vs B and FTTI from measured 100 N / 4–200 mm traces; pinch current/Hall/strip thresholds and bump discrimination over temperature and voltage; reversal travel market matrix; µA sleep budget and E-19 exemption; LDF schedules and hierarchical NAD map; SecOC key/freshness provisioning; production DIDs/RIDs/DTCs; ZCU↔DCU↔leaf diagnostic timing; UN R156 01 series RXSWIN scope and mechanical release verification.

---

## References

1. EUR-Lex. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements (100 N, 200 mm rod, 50 mm reopen)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) and [UN R21 Rev.2/Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) (accessed 2026-12-26).
2. ISO / UNECE. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [UN R21 para 5.8 (EUR-Lex mirror)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A42008X0716%2801%29) (accessed 2026-12-26).
3. GB 11552-2009. [Interior fittings and electric window/roof anti-pinch, para 4.8](https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf) (accessed 2026-12-26).
4. eCFR / Chinese Standard. [49 CFR 571.118 — FMVSS No. 118, S5 automatic reversal and S8.1 test rods](https://www.ecfr.gov/current/title-49/section-571.118), [NHTSA power liftgate interpretation](https://www.nhtsa.gov/interpretations/powerliftgate) and [QC/T 1210-2024 paras 4.1–4.2](https://www.chinesestandard.net/PDF.aspx/QCT1210-2024) (accessed 2026-12-26).
5. LIN-CiA / ISO. [LIN 2.2A Specification Package](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf), [LIN standards overview](https://lin-cia.org/standards) and [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
6. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf), [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
7. ISO / AUTOSAR. [ISO 14229-1:2026 — UDS application layer](https://www.iso.org/standard/87962.html), [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7:2015 public sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
8. ISO. [ISO 26262-9:2018](https://www.iso.org/standard/68391.html), [ISO 26262-4:2018 — system-level product development](https://www.iso.org/standard/68386.html?browse=ics) and [ISO 21448:2022 — SOTIF](https://www.iso.org/standard/72482.html) (accessed 2026-12-26).
9. IJSART. [Power-window ISO 26262 HARA and safety-mechanism case study (ASIL A, CRC + counter 99 % diagnostic coverage)](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf) (accessed 2026-12-26).
10. UNECE / UN Treaty Collection. [UN R156 01 series, ECE/TRANS/WP.29/2025/142](https://unece.org/sites/default/files/2025-10/ECE-TRANS-WP.29-2025-142e.pdf) and [C.N.237.2026.TREATIES-XI.B.16.156](https://treaties.un.org/doc/Publication/CN/2026/CN.237.2026-Eng.pdf) (accessed 2026-12-26).
11. ISO. [ISO 16750-2:2023 — environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
12. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [LV 124 E-series laboratory overview](https://www.testxchange.com/magazine/lab-tests-lv-124) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [Body Control Module dossier](./ecu-bd-bcm.md) · [OTA dossier](./ecu-sy-ota.md).

