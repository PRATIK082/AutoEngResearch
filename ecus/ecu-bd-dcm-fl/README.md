# ECU-BD-DCM-FL ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-fl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-fl.md).

# ECU-BD-DCM-FL — Door Control Module — Front Left: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-DCM-FL` · **Canonical name:** Door Control Module — Front Left · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `WEB-B`, hosted in `ZCU-FL`, `S32K3` SoC class, LIN + CAN FD + UDSonLIN, ASIL-B *(illustrative pending OEM HARA)*, placement `ZCU` with persistent edge DCU reality ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md).

**Evidence convention.** Every numeric value is either tied to a cited URL in [References](#references) (all accessed 2026-12-26) or explicitly marked *(illustrative)* / *(assumption)*. A published ISO 26262 power-window HARA assigns **ASIL A** to "avoid unintended closing" [Ref 9]; catalogue ASIL-B is therefore *(illustrative)* pending OEM HARA, while UN R21 / GB 11552 / FMVSS 118 are performance regulations, not ASIL assignments [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-03. All DTC hex codes, NADs, current thresholds and debounce values are *(illustrative)*.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-DCM-FL` is the **front-left door edge control unit** in the production door-electronics topology: a persistent metal DCU (or smart edge node integrated with `ZCU-FL`) that owns local latch/cinch, lock actuator, window-lift H-bridge with anti-pinch, mirror fold/heat/dim, local switch matrix, and LIN commander duties toward selected rear DCUs or smart window/latch edge nodes [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2 (gap G-02). `ECU-BD-DOOR` owns vehicle-level aggregate policy; this dossier owns the front-left physical control loop and its local gateway responsibilities [D4 derivation](../domains/04-body-comfort-lighting.md) §6.

1. **Boot, normalisation and state reconstruction.** HSM-verified A/B slot boots AUTOSAR CP; window position is normalised via top/bottom soft-stop learn, and confirmed lock/child-lock states are reconstructed from CRC-checked double-buffered NVM; invalid NVM defaults to `AJAR_UNKNOWN`, one-touch-up and global close inhibited, mechanical release preserved *(assumption)*.
2. **Wake qualification.** Handle switch, local window/lock switch, LIN wake pulse (250 µs–5 ms, normative [Ref 5]) or CAN FD partial-networking wake qualifies in the SBC; latch bounce does not wake the network (80 ms qualification with plausibility, *illustrative*) [Ref 3].
3. **Authority and message validation.** CAN FD `DDM_LockCmd`, `WinCmd` and `CrashUnlockReq` from `ZCU-FL`/`ECU-BD-BCM` are checked by SecOC (MAC + freshness via PduR/CSM) and E2EXf (CRC/counter/Data-ID via RTE); independently E2E-monitored crash unlock bypasses comfort authentication [Ref 6, Ref 3].
4. **Latch, lock and cinch execution.** `SWC-DCMFL-LATCH` debounces half-latch/full-latch/ratchet/child-lock switches, executes lock/unlock and soft-close cinch with stall and timeout cut-off *(1.5 s illustrative)*, and reports confirmed per-door status [Ref 3].
5. **Local window anti-pinch loop.** `SWC-DCMFL-WIN` closes the ≤100 N / 4–200 mm reversal loop inside the DCU I/O island using Hall position, shunt current and optional pinch strip; reversal command ≤100 ms and H-bridge cut-off ≤20 ms *(assumptions)* [Ref 2, Ref 4, Ref 9].
6. **Front-drives-rear LIN commander.** Where fitted, this DCU acts as LIN master toward `ECU-BD-DCM-RL` or a smart window-lift edge node, running its own schedule table and reporting aggregated status to `ZCU-FL` over CAN FD [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-02/G-10.
7. **Mirror and local switch control.** `SWC-DCMFL-MIR` drives fold, heating and electrochromic dimming with obstruction/thermal protection; local door switches are acquired with debounce and prioritised against remote commands.
8. **Hierarchical UDSonLIN gateway and updates.** `SWC-DCMFL-DIAG` terminates ZCU-routed UDS requests and gateways `0x3C`/`0x3D` segments to leaf NADs behind this DCU, with `0x27`/`0x29` authentication for motion; A/B updates preserve park/lock state and RXSWIN compatibility per UN R156 01 series [Ref 7, Ref 10].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-DCM-FL` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Active local safety island.** Anti-pinch reversal ≤100 ms *(assumption)* and H-bridge cut-off ≤20 ms *(assumption)* run locally at the front-left door; no `HPC-CENTRAL` or `ZCU-FL` round trip is on the pinch path [D4 derivation](../domains/04-body-comfort-lighting.md) §1. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary physical placement.** High-current latch, lock, window and mirror H-bridges terminate inside the front-left door; production door-zone ICs integrate CAN FD + LIN transceivers and H-bridges [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Vehicle walk-away policy and theming remain on `ECU-BD-BCM` / `HPC-CENTRAL`; this DCU executes authenticated local commands. |
| **G4** | Redundancy, portability, failover across hardware | **No runtime I/O failover.** Adjacent ZCU cannot host-swap the door H-bridges without duplicated power stages; mechanical release and local anti-pinch are the safety fallback [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Production reality / migration exception.** Persistent DCU hardware and supplier-owned motor-control binaries remain valid; new policy integrates at the CAN FD boundary *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | Front-left door physical DCU / smart edge node attached to `ZCU-FL` over CAN FD; LIN commander toward selected rear or smart-window leaf nodes *(catalogue + G-02/G-10)*. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair, SBC watchdog and integrated door-zone H-bridge/LIN/CAN FD interfaces *(assumption)*. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 6]: Application SWCs → RTE → `Com`, `PduR`, `CanIf`, `LinIf`, `LinSM`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm` and `Dem`, `NvM`, `WdgM`, `FiM` → MCAL (`Mcu`, `Pwm`, `Adc`, `Dio`, `Gpt`, `Can`, `Lin`). |
| **Networks** | CAN FD to `ZCU-FL` (ISO 11898-1/-2, little-endian payloads unless a service contract states otherwise), LIN 2.2A / ISO 17987 commander on private door sub-bus 1–20 kbit/s (19.2 kbit/s typical), 1–8 data bytes, PID parity, enhanced checksum for 2.x signal frames and classic checksum for `0x3C`/`0x3D` diagnostic frames [Ref 5, Ref 7]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load-dump class A or B per vehicle architecture [Ref 11]; anti-pinch validity window 9–16 V and −30 °C to +80 °C per QC/T 1210-2024 [Ref 4]. |
| **Quiescent current** | Sourced target <100 µA per 12 V always-on ECU [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01; LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` for wake-capable supply [Ref 12]. |
| **Thermal / EMC** | H-bridge I2t thermal model with shutdown and cooldown *(150 °C illustrative)*; ISO 16750-2 excludes EMC, so CISPR 25, ISO 11452 and UN R10 apply separately [Ref 11]. |
| **Safety / security** | Published ASIL A power-window HARA [Ref 9]; catalogue ASIL-B *(illustrative pending OEM HARA)*; ISO 21448:2022 SOTIF for bump-vs-pinch discrimination; ISO/SAE 21434 TARA for SecOC and `0x27`/`0x29` diagnostic gates [Ref 7, Ref 8, Ref 9]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-DCM-FL` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Manual window lift with anti-pinch, central lock, no soft-close cinch or mirror fold | `SWC-DCMFL-LATCH` disables cinch; `SWC-DCMFL-MIR` limited to heating |
| `VAR-PSUV-001` (premium SUV) | One-touch up/down, soft-close cinch, mirror fold/heat/dim, front-drives-rear LIN master | Full 4 SWCs; hierarchical ZCU↔DCU↔smart-window UDSonLIN routing |
| `VAR-CVAN-001` (commercial van) | 24 V code E, reinforced latch/lock duty, no passenger convenience mirror fold | 24 V H-bridge qualification [Ref 11]; simplified mirror gating |

### 1.5 Diagram — front-left DCU physical and LIN commander topology

```mermaid
flowchart TD
  ZFL["ZCU-FL and ECU-BD-BCM"] -->|"CAN FD SecOC and E2E"| DCM["ECU-BD-DCM-FL edge DCU"]
  SRS["ECU-CH-SRS CrashUnlockReq"] -->|"Independent E2E via ZCU-FL"| DCM
  SW["Front-left window lock and handle switches"] --> DCM
  DCM --> LATCH["SWC-DCMFL-LATCH"]
  DCM --> WIN["SWC-DCMFL-WIN"]
  DCM --> MIR["SWC-DCMFL-MIR"]
  LATCH --> ACT["Latch cinch and lock actuators"]
  WIN --> HB["Window H-bridge Hall shunt and pinch strip"]
  HB --> MOT["Front-left window motor"]
  MIR --> MIRHW["Mirror fold heat and dim outputs"]
  DCM -->|"LIN 2.2A commander 0x3C and 0x3D"| REAR["ECU-BD-DCM-RL or smart window edge node"]
  DCM --> DIAG["SWC-DCMFL-DIAG"]
  HB --> DIAG
  DIAG --> DEM["Dcm and Dem"]
  TEST["Authorised tester via DoIP and ZCU-FL"] --> DEM
```

Traces: `REQ-BODY-DOOR-001`, `REQ-BODY-WIN-002`, `REQ-BODY-DOOR-045`, `REQ-BD-DI-002`.

### 1.6 Diagram — local anti-pinch and latch safe-state power path

```mermaid
flowchart LR
  SUP["KL30 and crank dip monitor"] --> REG["Voltage validity 9 to 16 V"]
  CMD["Local switch or CAN FD WinCmd"] --> VAL["E2EXf and position normalisation"]
  REG --> VAL
  VAL --> DRV["Dual-inverted H-bridge enable"]
  DRV --> MOT["Window motor and regulator"]
  MOT --> CUR["Shunt current"]
  MOT --> HALL["Hall position and edges"]
  MOT --> STRIP["Pinch strip"]
  CUR --> EST["Force estimator and bump discrimination"]
  HALL --> EST
  STRIP --> EST
  EST -->|"Obstacle above 100 N limit"| REV["Reverse command within 100 ms assumption"]
  EST -->|"Hall or current fault"| CUT["Hardware cut-off and inhibit auto-up"]
  REV --> DRV
  CUT --> DRV
  CUT --> DEM["Dem event and CAN FD status to ZCU-FL"]
```

Traces: `REQ-BODY-WIN-002`, `REQ-BODY-WIN-007`; 100 N / 4–200 mm normative [Ref 2, Ref 4], reversal timing *(assumption)*.

---

## 2. Use-Case Catalogue (6 `UC-DCMFL-*`)

All timing, current and torque values are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-DCMFL-01` | Central lock and crash unlock actuation | Authenticated `DDM_LockCmd` or E2E-valid `CrashUnlockReq` | `SWC-DCMFL-LATCH` | ASIL A egress *(published HARA context)* / QM lock | Drive lock actuator, confirm within 300 ms *(illustrative)*, mechanical release retained | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-028` |
| `UC-DCMFL-02` | Latch plausibility and soft-close cinch | Half-latch/full-latch/ratchet switches, cinch enabled | `SWC-DCMFL-LATCH` | ASIL A *(canonical latch-switch class)* | Reject contradictory switches, hold `AJAR_UNKNOWN`; cinch stop ≤100 ms after full latch, 1.5 s timeout *(illustrative)* | `REQ-BODY-DOOR-004`, `REQ-BODY-DOOR-037` |
| `UC-DCMFL-03` | One-touch-up anti-pinch reversal | Normalised window, closing in 4–200 mm zone, obstacle rod | `SWC-DCMFL-WIN` | ASIL A *(published HARA)* / catalogue ASIL-B *(illustrative)* | Reverse before 100 N; reopen ≥50 mm (UN R21) / ≥125 mm (FMVSS 118) or 200 mm rod clearance | `REQ-BODY-WIN-002`, `SCN-BODY-WIN-002` |
| `UC-DCMFL-04` | Hall/stall/low-voltage degradation | Hall stuck, motor overcurrent, supply <9 V *(illustrative)*, LIN >300 ms *(illustrative)* | `SWC-DCMFL-WIN`, `SWC-DCMFL-DIAG` | ASIL A *(published HARA)* | Stop motor ≤100 ms *(illustrative)*, inhibit auto-up/global close, keep local manual with anti-pinch, DTC | `REQ-BODY-WIN-007`, `REQ-BODY-WIN-009`, `REQ-BODY-WIN-010` |
| `UC-DCMFL-05` | Mirror fold, heat and dim with obstruction | Lock/unlock fold request, defrost or ambient dim command | `SWC-DCMFL-MIR` | QM / ASIL-B fold pinch *(assumption)* | Obstruction cut-back, thermal derate, report mirror status to `ZCU-FL` | `REQ-BD-IF-003`, `REQ-BD-EN-003` |
| `UC-DCMFL-06` | Hierarchical UDSonLIN gateway to leaf NAD | Authorised tester targets this DCU or a rear/smart-window leaf NAD | `SWC-DCMFL-DIAG` | QM / security-critical | `0x3C`/`0x3D` segmented routing, `0x27`/`0x29` gate, standstill + 30 s cap, Dem snapshot | `REQ-BODY-DOOR-045`, `REQ-BODY-WIN-008`, `REQ-BD-DI-002` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-DCMFL-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-DOOR-*`, `REQ-BODY-WIN-*` and `REQ-BD-*` IDs.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMFL-FN-001` | SYS.1 | On an authenticated `DDM_LockCmd` or E2E-valid crash unlock, the front-left DCU shall drive the lock actuator and report the confirmed lock state within 300 ms *(illustrative)*; a crash unlock shall bypass comfort authentication but never override an engaged child lock. | Access, egress and child safety. | ASIL A egress *(canonical)* / QM lock | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-028`, `REQ-BODY-DOOR-023` | HIL lock/crash matrix, bench actuator rig and vehicle egress | `UC-DCMFL-01` |
| `REQ-DCMFL-FN-002` | SWE.1 | While closing the window in the 4–200 mm opening zone, the DCU shall stop and reverse before squeezing force exceeds **100 N** on the normative test rod and reopen to at least initial position, ≥50 mm (UN R21 / GB 11552), ≥125 mm (FMVSS 118 S5.2) or 200 mm rod clearance; anti-pinch shall remain armed on every closing attempt. | Prevent crushing/pinching injuries. | ASIL A *(published HARA [Ref 9])* / catalogue ASIL-B *(illustrative)* | `REQ-BODY-WIN-002`, `REQ-BODY-WIN-003`, `SCN-BODY-WIN-002` | Bench pinch-force rig with 10 ± 0.5 N/mm and ≥65 N/mm rods; HIL injection | `UC-DCMFL-03` |
| `REQ-DCMFL-FN-003` | SWE.1 | The DCU shall debounce and check plausibility of half-latch, full-latch, ratchet and child-lock switches, hold `AJAR_UNKNOWN` on contradiction, and stop soft-close cinch within 100 ms *(illustrative)* after full latch or after a 1.5 s timeout *(illustrative)*. | Prevent false ajar state and uncontrolled cinch motion. | ASIL A *(canonical latch plausibility)* / QM cinch | `REQ-BODY-DOOR-004`, `REQ-BODY-DOOR-037`, `REQ-BODY-DOOR-038` | HIL bounce 1–100 ms and contradiction injection, bench latch rig | `UC-DCMFL-02` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMFL-PT-001` | SYS.2 | Anti-pinch detection-to-reversal command ≤100 ms and H-bridge cut-off ≤20 ms *(assumptions to be validated against 100 N / 4–200 mm traces)*; Hall/motor fault motor stop ≤100 ms *(illustrative)* and LIN timeout >300 ms *(illustrative)* aborts remote/one-touch closing. | Close the safety loop in the front-left door I/O island. | ASIL A *(published HARA)* / catalogue ASIL-B *(illustrative)* | `REQ-BODY-WIN-002`, `REQ-BODY-WIN-007`, `REQ-BODY-WIN-009`, `HAZ-BD-001` | HIL worst-case latency with CAN FD severed and bench force-trace timing | `UC-DCMFL-03`, `UC-DCMFL-04` |
| `REQ-DCMFL-PT-002` | SWE.2 | `SWC-DCMFL-WIN` shall run in a 2 ms cyclic task with hardware comparator cut-off, `SWC-DCMFL-LATCH` and `SWC-DCMFL-DIAG` in a 10 ms task, WCET <= 30 % of each period *(illustrative)*; private LIN commander 19.2 kbit/s typical [Ref 5]. | Deterministic isolation of pinch and latch tasks. | ASIL A / QM | `REQ-BD-PT-003`, `REQ-BODY-WIN-009` | WCET measurement on target and LIN schedule audit | `UC-DCMFL-02`, `UC-DCMFL-03` |
| `REQ-DCMFL-PT-003` | NFR | DCU parked current shall target <100 µA per 12 V always-on ECU *(sourced target)* and LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 12]; latch bounce shall not wake the network (80 ms qualification with plausibility, *illustrative*) [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. | Prevent battery discharge and phantom wakes. | QM / P2 | `REQ-BODY-DOOR-026`, `REQ-BODY-DOOR-037`, `REQ-BD-PT-004` | LV 124 E-19 12 h soak and unplanned-wake counter | `UC-DCMFL-01`, `UC-DCMFL-04` |

### 3.3 Safety requirements (ISO 26262 / SOTIF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMFL-SF-001` | HAZ / SYS.1 | Safety Goal: prevent unintended window closing and preserve crash egress and mechanical release under single-point faults in the front-left door. Published HARA yields **ASIL A**; catalogue ASIL-B is *(illustrative)* pending OEM HARA [Ref 8, Ref 9]. | ISO 26262 concept-phase safety goal. | ASIL A *(published HARA)* / ASIL-B *(catalogue illustrative)* | `HAZ-BD-001`, `REQ-BODY-WIN-002`, `REQ-BODY-DOOR-028` | HARA/FTA/FMEA and ISO 26262-9 DFA review | `UC-DCMFL-01`, `UC-DCMFL-03` |
| `REQ-DCMFL-SF-002` | SYS.2 | TSR: Hall position, shunt current and pinch-strip inputs shall be plausibility-checked, H-bridge enable shall use dual-inverted storage plus hardware cut-off, and safe state = motor off, anti-pinch armed for any permitted closing, latches mechanically retained [Ref 9]. | Detect random/systematic faults and ensure FFI from QM mirror/comfort runnables [Ref 8]. | ASIL A *(published HARA)* / ASIL-B *(catalogue illustrative)* | `REQ-BODY-WIN-007`, `REQ-BODY-DOOR-009`, `REQ-BD-SF-002` | Fault injection on Hall stuck, current sense, dual-word and watchdog | `UC-DCMFL-03`, `UC-DCMFL-04` |
| `REQ-DCMFL-SF-003` | SWE.1 | SSR: absent heartbeat shall not assert closing; on Hall/current/LIN fault, one-touch-up and global close shall be inhibited while local manual motion with valid anti-pinch remains; ISO 21448:2022 SOTIF shall cover bump-vs-pinch discrimination over −30 °C to +80 °C and 9–16 V [Ref 4, Ref 9]. | Fail-safe on sensor loss and intended-functionality misclassification. | ASIL A *(published HARA)* / ASIL-B *(catalogue illustrative)* | `REQ-BODY-WIN-007`, `REQ-BODY-WIN-010`, `REQ-BODY-DOOR-009` | Unit fault injection, HIL bump-vs-pinch matrix and cold chamber | `UC-DCMFL-03`, `UC-DCMFL-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMFL-SE-001` | SYS.2 | CAN FD lock, window and crash-unlock command I-PDUs shall be protected by SecOC MAC + freshness value via PduR/CSM and E2EXf via RTE; replay or MAC mismatch shall be rejected without changing lock/window state [Ref 6]. | Authenticity and freshness of externally reachable motion commands. | Security P1 *(assumption)* | `REQ-BODY-DOOR-010`, `REQ-BD-SE-002` | SecOC replay, spoofing and truncated-MAC negative tests | `UC-DCMFL-01`, `UC-DCMFL-03` |
| `REQ-DCMFL-SE-002` | SWE.1 | Protected diagnostic actuator control (`0x2F`) and routines (`0x31`) that move the latch, window or mirror shall require `0x27` SecurityAccess or `0x29` Authentication plus standstill and a calibrated actuation cap *(illustrative 30 s)* [Ref 7]. | Prevent unauthorised physical motion via diagnostics. | Security P1 *(assumption)* | `REQ-BODY-DOOR-045`, `REQ-BODY-WIN-008`, `REQ-BD-SE-003` | UDS authentication bypass and speed-interlock test | `UC-DCMFL-06` |
| `REQ-DCMFL-SE-003` | SWE.2 | A/B software updates shall be signature-verified, preserve safe output defaults and mechanical release on rollback, and verify RXSWIN compatibility where type-approval-relevant software changes (UN R156 01 series) [Ref 10]. | Secure update lifecycle and regulatory integrity. | Security P1 *(assumption)* | `REQ-SY-OTA-SEC-003`, `REQ-BD-CF-004` | Signed-rollback test and RXSWIN integrity audit | `UC-DCMFL-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMFL-DI-001` | SYS.2 | The DCU shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` terminated via `ZCU-FL` DoIP/CAN FD routing, with `Dcm` at OSI layers 5–7 and `Dem` event/snapshot storage; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative)* [Ref 7]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BODY-DOOR-008`, `REQ-BODY-WIN-008`, `REQ-BD-DI-001` | UDS conformance suite and timing measurement | `UC-DCMFL-06` |
| `REQ-DCMFL-DI-002` | SWE.2 | Where this DCU commands rear or smart-window leaf nodes, it shall route UDSonLIN `0x3C` master request / `0x3D` slave response with classic checksum, physical NAD `0x01`–`0x7D`, functional NAD `0x7E` single-frame only, `0x7F` broadcast and `0x00` go-to-sleep; `ZCU-FL` routes DoIP/UDS to this DCU as diagnostic application gateway [Ref 7] (gap G-10). | Reach every leaf edge node without NAD collision. | QM / P1 | `REQ-BODY-WIN-009`, `REQ-BD-DI-002` | ZCU↔DCU↔leaf segmentation, NAD collision and starvation tests | `UC-DCMFL-06` |
| `REQ-DCMFL-DI-003` | SWE.3 | DTCs shall store supply voltage, motor current, Hall position, estimated pinch force, latch switch bitmap, temperature and SecOC/E2E counters; `0x31` RoutineControl shall cover window normalisation, pinch self-test and cinch calibration with checksummed NVM result *(DTC hex codes illustrative)* [Ref 7]. | Traceable diagnosis, EOL normalisation and nuisance-reversal analysis. | QM / P2 | `REQ-BODY-DOOR-008`, `REQ-BODY-WIN-008` | Fault injection plus `0x19` snapshot readback | `UC-DCMFL-02`, `UC-DCMFL-04` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMFL-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and gate absent cinch, mirror-fold and rear LIN commander channels at a configuration gate; invalid CRC defaults to one-touch-up and global close inhibited with mechanical release retained. | One binary across variants with deterministic safe fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BODY-WIN-010` | Variant matrix test and NVM CRC corruption test | `UC-DCMFL-01`, `UC-DCMFL-03` |
| `REQ-DCMFL-CF-002` | SWE.2 | LDF, NAD tables, private LIN schedule slots, pinch force/current thresholds and soft-stop learn data shall be generated from the canonical D4 topology with unique NAD per responder and CRC-protected calibration sets [Ref 5, Ref 7]. | Avoid frame collision and calibration drift. | ASIL A *(published HARA)* / QM | `REQ-BD-CF-002`, `REQ-BODY-WIN-009` | LDF static audit and bus schedule timing trace | `UC-DCMFL-03`, `UC-DCMFL-06` |
| `REQ-DCMFL-CF-003` | SWE.3 | Market coding shall select UN R21 / GB 11552 versus FMVSS 118 reversal travel and child-lock policy by data without forking safety mechanism source code; `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 2, Ref 3, Ref 4, Ref 11]. | Regulatory compliance by configuration. | QM / ASIL A *(published HARA)* | `REQ-BD-CF-003`, `REQ-BODY-WIN-002` | Market-coding regression and reversal-travel witness | `UC-DCMFL-03` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMFL-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, `E2EXf` via RTE and SecOC MAC + freshness on `DDM_LockCmd`, `WinCmd` and `CrashUnlockReq` [Ref 6]. | Interoperable, tamper-evident ZCU↔DCU communication. | ASIL A *(published HARA)* / QM | `REQ-BD-IF-001`, `REQ-BODY-DOOR-010` | Bus trace with CRC/counter/MAC fault injection | `UC-DCMFL-01`, `UC-DCMFL-03` |
| `REQ-DCMFL-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity, enhanced checksum for 2.x responders, classic checksum for `0x3C`/`0x3D`, and a payload counter on window/latch frames *(illustrative)* [Ref 5, Ref 7]. | Detect corrupted or stale leaf-node motion data. | ASIL A *(published HARA)* / QM | `REQ-BD-IF-003`, `REQ-BODY-WIN-009` | LIN conformance and checksum/counter fault injection | `UC-DCMFL-04`, `UC-DCMFL-06` |
| `REQ-DCMFL-IF-003` | SWE.1 | `DDM_LockCmd`, `DDM_DoorStatus`, `WinCmd`, `HallPos` and `MirrorFoldCmd` over CAN FD / LIN shall carry a sequence counter; timeout *(illustrative 300 ms CAN FD and LIN)* shall abort remote/one-touch closing while keeping local manual with anti-pinch [Ref 6]. | Safe degradation on service loss. | ASIL A *(published HARA)* / QM | `REQ-BD-IF-002`, `REQ-BD-IF-004`, `REQ-BODY-WIN-009` | Network fault injection and E2E status check | `UC-DCMFL-01`, `UC-DCMFL-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMFL-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load-dump class A or B per vehicle architecture; 24 V variant uses code E 10–32 V [Ref 11]. | Electrical stress survival without unsafe powered motion. | ASIL A *(published HARA)* / QM | `REQ-BODY-DOOR-009`, `REQ-BODY-WIN-010`, `REQ-BD-EN-001` | ISO 16750-2 lab qualification and functional status check | `UC-DCMFL-04` |
| `REQ-DCMFL-EN-002` | HWE | Anti-pinch and H-bridge shall be qualified over QC/T 1210-2024 9–16 V and −30 °C to +80 °C with road-bump discrimination [Ref 4]; LV 124 E-01..E-23 electrical tests apply [Ref 12]; EMC qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 11]. | Correct split of electrical, climatic and EMC test scopes. | QM / P1 | `REQ-BD-EN-002`, `REQ-BODY-WIN-007` | Climate chamber, LV 124 and EMC test reports | `UC-DCMFL-03`, `UC-DCMFL-04` |
| `REQ-DCMFL-EN-003` | HWE | H-bridge and motor shall detect stall/overcurrent within 1 s *(illustrative)*, apply I2t thermal derate and cooldown *(150 °C shutdown illustrative)*, and cut current on hard short while preserving manual mechanical release [Ref 4]. | Prevent motor/fire damage and retain escape. | QM / P1 | `REQ-BODY-WIN-006`, `REQ-BODY-WIN-007`, `REQ-BD-EN-003` | Locked-rotor bench, thermal chamber and HIL current injection | `UC-DCMFL-04` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-DCMFL-001` | Front-left DCU domain intent: latch/lock/cinch, window anti-pinch, mirror, front-drives-rear LIN commander, µA sleep and hierarchical diagnostics across `VAR-*` | `ATP-DCMFL-001` (Acceptance Test Plan) | Vehicle-level access, egress and anti-pinch regulatory acceptance | `REQ-DCMFL-FN-001`..`003`, `REQ-BODY-WIN-002` | **Status**: Approved |
| `SYS.1` | `SYS1-DCMFL-001` | Vehicle functional and safety goals: 300 ms lock feedback *(illustrative)*, crash egress, ≤100 N pinch before reversal [Ref 2, Ref 3, Ref 4], reversal travel [Ref 2, Ref 4] | `ATP-DCMFL-002` (Vehicle Acceptance) | HARA/SOTIF review, pinch-force rig witness, UN R21 / GB 11552 / FMVSS 118 tests | `REQ-DCMFL-SF-001`, `REQ-DCMFL-FN-002` | **Status**: Approved |
| `SYS.2` | `SYS2-DCMFL-001` | Allocation to front-left door edge DCU, CAN FD to `ZCU-FL`, private LIN commander, TSRs, FTTI ≤100 ms *(assumption)*, SecOC/E2EXf, G2 + G1 + G5 | `STP-DCMFL-001` (System Test Plan) | HIL network fault injection, ZCU↔DCU↔leaf gateway, crank dips, latch plausibility | `REQ-DCMFL-PT-001`, `REQ-DCMFL-SF-002`, `REQ-DCMFL-IF-001` | **Status**: Approved |
| `HAZ` | `HAZ-DCMFL-001` | HARA / FTA / FMEA + ISO 21448:2022 SOTIF for unintended closing, pinch blind spots, latch contradiction and crash egress | `ATP-DCMFL-003` (Safety/SOTIF Acceptance) | Confirm published ASIL A vs catalogue ASIL-B, DFA and FFI evidence | `REQ-DCMFL-SF-001`..`003`, `HAZ-BD-001` | **Status**: Approved |
| `HWE` | `HWE-DCMFL-001` | Window/latch/mirror H-bridges, Hall/current/pinch-strip acquisition, SBC watchdog hardware cut-off, ISO 16750-2 / LV 124 / QC/T 1210-2024 | `STP-DCMFL-002` (Hardware Integration Test) | Bench locked-rotor, short circuit, thermal, E-19/E-22, cold chamber | `REQ-DCMFL-EN-001`..`003`, `REQ-BODY-WIN-007` | **Status**: Approved |
| `SWE.1` | `SWE1-DCMFL-001` | Software safety/security requirements: dual-inverted H-bridge enables, E2E/SecOC rejection, pinch reversal, latch plausibility, `0x27`/`0x29` diagnostic gate | `ITP-DCMFL-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, pinch and diagnostic negative tests | `REQ-DCMFL-SF-003`, `REQ-DCMFL-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-DCMFL-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 2/10 ms runnable scheduling, BSW `Com`/`PduR`/`SecOC`/`E2EXf`/`Dcm`/`Dem`/`NvM`/`LinSM` mapping [Ref 6] | `ITP-DCMFL-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-DCMFL-PT-002`, `REQ-DCMFL-DI-002`, `REQ-DCMFL-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-DCMFL-001` | Module/detailed design: per-SWC state machines, force estimation, latch plausibility, bounded loops, error return codes | `UTP-DCMFL-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-DCMFL-DI-003`, `REQ-DCMFL-CF-003`, `REQ-DCMFL-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-DCMFL-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted safety word, explicit init, Dem call | `UTP-DCMFL-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-DCMFL-SF-002`, `REQ-DCMFL-SE-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-DCMFL-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-DCMFL-001`/`002`, `HAZ-DCMFL-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-DCMFL-001`, `STP-DCMFL-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-DCMFL-001` | HARA / FTA / SOTIF for anti-pinch, latch and egress | Feeds `SYS1-DCMFL-001` Safety Goal and `SYS2-DCMFL-001` TSR | ISO 26262 / ISO 21448 review | **Status**: Approved |
| `ARCH-DCMFL-001`, `ITP-DCMFL-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-DCMFL-001`, `UTP-DCMFL-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-DCMFL-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HAZ` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

**Implements**: `REQ-DCMFL-FN-002` → `HAZ-DCMFL-001` → `SYS2-DCMFL-001` → `SWC-DCMFL-WIN` → `UTP-DCMFL-001`, verified by `ATP-DCMFL-002` pinch-force rig witness. **Implements**: `REQ-DCMFL-DI-002` → `SWC-DCMFL-DIAG` → `ITP-DCMFL-002` ZCU↔DCU↔leaf gateway test.

### 4.3 Diagram — global operating-mode state machine

```mermaid
stateDiagram-v2
  state "SLEEP" as SLEEP
  state "WAKE_QUALIFY" as WAKE_QUALIFY
  state "LATCH_MONITOR" as LATCH_MONITOR
  state "CRASH_UNLOCK" as CRASH_UNLOCK
  state "WINDOW_CLOSING" as WINDOW_CLOSING
  state "ANTIPINCH_REVERSE" as ANTIPINCH_REVERSE
  state "DEGRADED_LV" as DEGRADED_LV
  state "DIAG_GATEWAY" as DIAG_GATEWAY
  state "SAFE_MECHANICAL" as SAFE_MECHANICAL
  [*] --> SLEEP
  SLEEP --> WAKE_QUALIFY: "Handle latch LIN pulse or CAN wake"
  WAKE_QUALIFY --> LATCH_MONITOR: "E2E CRC counter Data-ID OK"
  WAKE_QUALIFY --> SAFE_MECHANICAL: "NVM CRC invalid or supply out of range"
  LATCH_MONITOR --> CRASH_UNLOCK: "E2E valid CrashUnlockReq top priority"
  CRASH_UNLOCK --> LATCH_MONITOR: "Unlock confirmed and crash cleared"
  LATCH_MONITOR --> WINDOW_CLOSING: "Authenticated one-touch or local close"
  WINDOW_CLOSING --> ANTIPINCH_REVERSE: "Force above 100 N limit or Hall stall"
  ANTIPINCH_REVERSE --> LATCH_MONITOR: "Reversal travel confirmed"
  WINDOW_CLOSING --> DEGRADED_LV: "Supply below 9 V or LIN timeout"
  DEGRADED_LV --> SAFE_MECHANICAL: "Motor off, auto-up and global close inhibited"
  DEGRADED_LV --> LATCH_MONITOR: "Supply valid and new request"
  LATCH_MONITOR --> DIAG_GATEWAY: "0x27 or 0x29 session and standstill"
  DIAG_GATEWAY --> SAFE_MECHANICAL: "Session timeout or authentication failure"
  LATCH_MONITOR --> SLEEP: "No requests and LIN go-to-sleep"
```

Traces: `REQ-BODY-WIN-002`, `REQ-BODY-WIN-010`, `REQ-BODY-DOOR-028`, `REQ-BODY-DOOR-037`.

### 4.4 Diagram — global crash, anti-pinch and hierarchical UDSonLIN interaction

```mermaid
sequenceDiagram
  participant "ZCU-FL and BCM" as ZFL
  participant "ECU-CH-SRS" as SRS
  participant "SWC-DCMFL-LATCH" as LAT
  participant "SWC-DCMFL-WIN" as WIN
  participant "SWC-DCMFL-DIAG" as DIAG
  participant "Rear or Smart Window Leaf" as LEAF
  participant "Dem and Dcm" as DEM
  ZFL->>LAT: "DDM_LockCmd CAN FD with SecOC"
  LAT->>ZFL: "DDM_DoorStatus confirmed lock and latch"
  SRS->>LAT: "CrashUnlockReq independent E2E"
  LAT->>LAT: "Unlock and inhibit child-lock and closing"
  ZFL->>WIN: "WinCmd one-touch up with E2E"
  WIN->>WIN: "Hall current and pinch strip monitored"
  WIN->>WIN: "Reverse within 100 ms assumption"
  WIN->>DEM: "Dem_SetEventStatus pinch reversal snapshot"
  DIAG->>LEAF: "0x3C master request routed by this DCU"
  LEAF-->>DIAG: "0x3D slave response with classic checksum"
  DIAG->>DEM: "Gateway log and UDS 0x19 response"
```

Traces: `REQ-BODY-DOOR-028`, `REQ-BODY-WIN-002`, `REQ-BODY-DOOR-045`, `REQ-DCMFL-DI-002`.

---

## 5. Per-SWC Design (4 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|
| `SWC-DCMFL-LATCH` | `SWC-BD-DCM-LATCH` | ASIL A *(canonical latch plausibility)* / catalogue ASIL-B | Latch switch debounce/plausibility, lock actuator, soft-close cinch, crash-unlock execution |
| `SWC-DCMFL-WIN` | `SWC-BD-DCM-WIN` | ASIL A *(published HARA [Ref 9])* / catalogue ASIL-B | Front-left window anti-pinch reversal, Hall/current/pinch-strip sensing, I2t stall and thermal |
| `SWC-DCMFL-MIR` | `SWC-BD-DCM-MIR` | QM / ASIL-B fold pinch *(assumption)* | Mirror fold, heating, electrochromic dim, obstruction and thermal protection |
| `SWC-DCMFL-DIAG` | `SWC-BD-DCM-DIAG` | QM / security-critical | UDS/Dem/Dcm, front-drives-rear UDSonLIN gateway, SecOC/E2E aggregation |

---

### 5.1 `SWC-DCMFL-LATCH` — Latch, Lock Actuator and Soft-Close Cinch

**Responsibility.** Sample and plausibility-check latch/child-lock switches, execute lock/unlock and soft-close cinch with stall/timeout cut-off, and honour crash-unlock dominance without child-lock bypass [Ref 3].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  CMD["DDM_LockCmd and CrashUnlockReq"] --> VAL["SecOC MAC and E2EXf check"]
  SW["Half full ratchet and child-lock switches"] --> DEB["Debounce and plausibility"]
  VAL --> ARB["Priority arbiter crash top"]
  DEB --> ARB
  NVM["Confirmed lock and child-lock NVM"] --> ARB
  ARB --> DRV["Lock actuator and cinch H-bridge"]
  DRV --> ACT["Latch lock and cinch motors"]
  ACT --> FB["Latch switch and actuator current feedback"]
  FB --> DEB
  ARB --> FAULT["Stall timeout contradiction detector"]
  FAULT --> DRV
  FAULT --> DEM["Dem and DoorStatus to ZCU-FL"]
```

Traces: `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-004`, `REQ-BODY-DOOR-037`, `REQ-BODY-DOOR-028`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms runnable entry"] --> SUP["Supply in 9 to 16 V and NVM CRC valid"]
  SUP -->|"No"| SAFE["Motor outputs off, latches mechanical, Dem event"]
  SUP -->|"Yes"| CRASH["E2E valid CrashUnlockReq"]
  CRASH -->|"Yes"| UNLOCK["Unlock non-child-locked latch, inhibit cinch and lock"]
  CRASH -->|"No"| PL["Latch switch plausibility OK"]
  PL -->|"No"| UNKNOWN["Hold AJAR_UNKNOWN, suppress auto-lock, Dem"]
  PL -->|"Yes"| E2E["SecOC MAC freshness and E2E OK"]
  E2E -->|"No"| SAFE
  E2E -->|"Yes"| CINCH["Half-latch and soft-close enabled"]
  CINCH -->|"Yes"| DRIVE["Cinch to full latch, stop within 100 ms or 1.5 s timeout"]
  CINCH -->|"No"| LOCK["Execute lock or unlock actuator command"]
  UNLOCK --> PUBLISH["Publish DDM_DoorStatus and Dem snapshot"]
  DRIVE --> PUBLISH
  LOCK --> PUBLISH
```

Traces: `REQ-BODY-DOOR-004`, `REQ-BODY-DOOR-028`, `REQ-BODY-DOOR-037`; supply and timing *(illustrative)*.

#### 5.1.3 Interaction sequence (half-latch cinch stall)

```mermaid
sequenceDiagram
  participant "ZCU-FL and BCM" as ZFL
  participant "SWC-DCMFL-LATCH" as LAT
  participant "Latch Switches and Cinch Motor" as HW
  participant "SWC-DCMFL-DIAG" as DIAG
  participant "Dem" as DEM
  HW-->>LAT: "Half-latch active and full-latch open"
  ZFL->>LAT: "SoftCloseEnabled and lock state"
  LAT->>HW: "Cinch motor drive with current supervision"
  HW-->>LAT: "Full-latch not reached within 1.5 s assumption"
  LAT->>HW: "Cut cinch motor and inhibit soft close"
  LAT->>DIAG: "Cinch stall and ajar status"
  DIAG->>DEM: "Dem_SetEventStatus with current and voltage snapshot"
  LAT-->>ZFL: "DDM_DoorStatus AJAR and cinch fault"
```

Traces: `REQ-BODY-DOOR-004`, `REQ-BODY-DOOR-008`, `SCN-BODY-DOOR-006`.

#### 5.1.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `DDM_LockCmd`, `CrashUnlockReq`, half/full/ratchet/child-lock switches, cinch and lock motor current, NVM lock state, SecOC/E2E status. |
| **Outputs** | `DDM_DoorStatus`, `ChildLockState`, `AjarVeto`, lock/cinch H-bridge commands, Dem events. |
| **Scheduling** | 10 ms cyclic runnable with immediate crash-unlock interrupt path *(illustrative)*; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | Switch debounce 20–50 ms and 80 ms wake qualification with plausibility *(illustrative)*, lock feedback 300 ms *(canonical)*, cinch stop ≤100 ms after full latch, cinch timeout 1.5 s *(illustrative)*, contradiction 500 ms *(illustrative)*. |
| **Failure modes / DTC / UDS** | Latch plausibility `B2210-01` *(illustrative)*; lock actuator stall `B2210-02` *(illustrative)*; cinch timeout `B2210-03` *(illustrative)*; crash signal lost `U0100` *(illustrative)*; `0x19`, `0x14`, `0x2F` under `0x27`/`0x29` [Ref 7]. |

---

### 5.2 `SWC-DCMFL-WIN` — Window Anti-Pinch and Motor Protection

**Responsibility.** Enforce ≤100 N reversal in the 4–200 mm opening zone using Hall position, shunt current and optional pinch strip, execute learned top/bottom soft stops, and inhibit unprotected closing on sensor or supply faults [Ref 2, Ref 3, Ref 4, Ref 9].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  CMD["WinCmd one-touch manual or global close"] --> ARM["Permission and anti-pinch arm gate"]
  POS["Hall position and normalisation"] --> ARM
  CUR["Shunt motor current"] --> EST["Force and slope estimator"]
  STRIP["Pinch strip pressure input"] --> EST
  SUP["Supply voltage and I2t thermal model"] --> ARM
  ARM --> DRV["H-bridge direction and PWM with dual-inverted enable"]
  EST --> CMP["Pinch threshold with bump discrimination"]
  CMP -->|"Pinch detected"| REV["Reverse command and travel counter"]
  CMP -->|"No pinch"| SOFT["Top soft-stop at learned 4 mm seal zone"]
  REV --> DRV
  SOFT --> DRV
  DRV --> MOT["Front-left window motor and regulator"]
  EST --> CUT["Hardware comparator cut-off and Dem"]
  CUT --> DRV
```

Traces: `REQ-BODY-WIN-002`, `REQ-BODY-WIN-006`, `REQ-BODY-WIN-007`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["2 ms anti-pinch runnable"] --> NORM["Normalised and supply in 9 to 16 V"]
  NORM -->|"No"| SAFE["Motor off, inhibit auto-up and global close, Dem event"]
  NORM -->|"Yes"| HALL["Hall edges and current sense plausible"]
  HALL -->|"No"| SAFE
  HALL -->|"Yes"| ZONE["Opening in 4 to 200 mm anti-pinch zone"]
  ZONE -->|"No"| SOFT["Top or bottom learned soft-stop, motor off"]
  ZONE -->|"Yes"| FORCE["Estimated force above calibrated 100 N margin"]
  FORCE -->|"Yes"| REV["Reverse H-bridge within 100 ms assumption"]
  FORCE -->|"No"| STALL["Current over stall limit or Hall no-progress"]
  STALL -->|"Yes"| CUT["Cut motor, reverse retry once, latch fault"]
  STALL -->|"No"| DRIVE["Continue closing with dual-inverted enable"]
  REV --> TRAVEL["Confirm 50 or 125 mm reopening or 200 mm rod clearance"]
  DRIVE --> END["Publish WindowStatus to ZCU-FL and DIAG"]
  SOFT --> END
  CUT --> END
```

Traces: `REQ-BODY-WIN-002`, `REQ-BODY-WIN-005`, `REQ-BODY-WIN-007`, `REQ-BODY-WIN-010`; 100 N / 4–200 mm normative [Ref 2, Ref 3, Ref 4], timing *(assumption)*.

#### 5.2.3 Interaction sequence (obstacle reversal and Hall fault)

```mermaid
sequenceDiagram
  participant "ZCU-FL and BCM" as ZFL
  participant "SWC-DCMFL-WIN" as WIN
  participant "Hall Current Strip and H-bridge" as HW
  participant "SWC-DCMFL-DIAG" as DIAG
  participant "Dem" as DEM
  ZFL->>WIN: "WinCmd one-touch up with E2E counter"
  WIN->>HW: "Dual-inverted H-bridge enable and PWM"
  HW-->>WIN: "Hall position and motor current"
  HW-->>WIN: "Force threshold crossed in 4 to 200 mm zone"
  WIN->>HW: "Reverse H-bridge within 100 ms assumption"
  HW-->>WIN: "Hall confirms reversal travel"
  WIN->>DEM: "Dem_SetEventStatus anti-pinch event with snapshot"
  WIN-->>ZFL: "WindowStatus reversed"
  HW--xWIN: "Hall edges stop despite motor drive"
  WIN->>HW: "Hardware cut-off and inhibit auto-up"
  DIAG->>DEM: "UDS 0x19 Hall fault readback"
```

Traces: `REQ-BODY-WIN-002`, `REQ-BODY-WIN-007`, `SCN-BODY-WIN-002`, `SCN-BODY-WIN-004`.

#### 5.2.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `WinCmd`, `GlobalCloseActive`, `ChildLockState`, Hall position/edges, shunt current, pinch strip, supply voltage, temperature, NVM normalisation/top-stop learn. |
| **Outputs** | `WindowStatus`, `PinchEvent`, `ReversalTravel`, H-bridge PWM/direction, dual-inverted enable word, Dem events. |
| **Scheduling** | 2 ms cyclic runnable in ASIL A *(published HARA)* partition; hardware comparator cut-off independent of MCU software; WCET <= 30 % of period *(illustrative)* [Ref 8, Ref 9]. |
| **Calibration** | Force/current threshold calibrated against 100 N / 4–200 mm rods, road-bump discrimination over −30 °C to +80 °C and 9–16 V [Ref 4], reversal travel ≥50 mm (UN R21 / GB 11552) / ≥125 mm (FMVSS 118 S5.2) / 200 mm rod clearance, 4 mm seal soft stop, I2t thermal model *(150 °C illustrative)*. |
| **Failure modes / DTC / UDS** | Pinch reversal event `B2210-04` *(illustrative)*; Hall fault `B2210-05` *(illustrative)*; motor open/short `B2210-06` *(illustrative)*; thermal inhibit `B2210-07` *(illustrative)*; normalisation required `B2210-08` *(illustrative)*; `0x19`, `0x14`, `0x31` normalisation [Ref 7]. |

---

### 5.3 `SWC-DCMFL-MIR` — Mirror Fold, Heating and Dimming

**Responsibility.** Execute mirror fold/unfold, heating and electrochromic dimming requests with obstruction/thermal cut-back, and report status to `ZCU-FL` [D4 derivation](../domains/04-body-comfort-lighting.md) §6.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  CMD["MirrorFoldCmd MirrorHeatCmd TintLevel"] --> VAL["SecOC and E2EXf validation"]
  LOCK["LockState and PowerModeState"] --> ARB["Fold and heat arbiter"]
  VAL --> ARB
  CUR["Fold motor current and heater temperature"] --> MON["Obstruction and thermal monitor"]
  ARB --> DRV["Fold H-bridge heater HSD and tint DAC"]
  MON -->|"Obstruction or overheat"| CUT["Cut back affected output and Dem"]
  CUT --> DRV
  DRV --> HW["Mirror fold motor heater element and EC glass"]
  DRV --> STATUS["MirrorStatus to ZCU-FL"]
  CUT --> DEM["Dem event"]
```

Traces: `REQ-BD-IF-003`, `REQ-BD-EN-003`, `REQ-BODY-DOOR-009`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms mirror runnable"] --> SUP["Supply valid and NVM coding OK"]
  SUP -->|"No"| SAFE["All mirror outputs off, Dem event"]
  SUP -->|"Yes"| E2E["SecOC MAC and E2E OK"]
  E2E -->|"No"| SAFE
  E2E -->|"Yes"| FOLD["Fold request with lock state permission"]
  FOLD -->|"Yes"| CUR["Motor current above obstruction limit"]
  CUR -->|"Yes"| CUT["Reverse or stop fold, latch fault, Dem"]
  CUR -->|"No"| DRIVE["Drive fold heater and tint within thermal limits"]
  FOLD -->|"No"| HEAT["Heater or dim request active"]
  HEAT -->|"Yes"| TEMP["Junction or glass temperature below derate"]
  TEMP -->|"No"| CUT
  TEMP -->|"Yes"| DRIVE
  HEAT -->|"No"| OFF["Outputs off and publish MirrorStatus"]
  DRIVE --> PUBLISH["Publish MirrorStatus to ZCU-FL"]
```

Traces: `REQ-BD-EN-003`, `REQ-BD-IF-003`; current/temperature thresholds *(illustrative)*.

#### 5.3.3 Interaction sequence (fold obstruction cut-back)

```mermaid
sequenceDiagram
  participant "ZCU-FL" as ZFL
  participant "SWC-DCMFL-MIR" as MIR
  participant "Fold Motor and Heater" as HW
  participant "SWC-DCMFL-DIAG" as DIAG
  participant "Dem" as DEM
  ZFL->>MIR: "MirrorFoldCmd fold with SecOC"
  MIR->>HW: "Fold H-bridge drive and current monitor"
  HW-->>MIR: "Current above obstruction threshold"
  MIR->>HW: "Stop fold and release torque"
  MIR->>DIAG: "Fold obstruction status"
  DIAG->>DEM: "Dem_SetEventStatus with current and temperature"
  MIR-->>ZFL: "MirrorStatus fold_fault, other mirror unaffected"
```

Traces: `REQ-BD-EN-003`, `REQ-BODY-DOOR-009`.

#### 5.3.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `MirrorFoldCmd`, `MirrorHeatCmd`, `TintLevel`, `LockState`, `PowerModeState`, fold motor current, heater/glass temperature, SecOC/E2E status. |
| **Outputs** | `MirrorStatus`, fold H-bridge, heater high-side, tint DAC command, Dem events. |
| **Scheduling** | 10 ms cyclic runnable in QM partition; WCET <= 30 % of period *(illustrative)*. |
| **Calibration** | Fold obstruction current threshold, fold travel timeout, heater derate/cut-back temperature, tint ramp rate *(illustrative)* [Ref 4]. |
| **Failure modes / DTC / UDS** | Fold obstruction `B2220-01` *(illustrative)*; heater open/short `B2220-02` *(illustrative)*; tint driver fault `B2220-03` *(illustrative)*; `0x19`, `0x22`, `0x2F` under `0x27` [Ref 7]. |

---

### 5.4 `SWC-DCMFL-DIAG` — Hierarchical UDSonLIN Gateway and Diagnostics

**Responsibility.** Supervise local DCU actuators and LIN leaf nodes, gateway `ZCU-FL`-routed UDS to front-drives-rear LIN nodes via `0x3C`/`0x3D`, enforce `0x27`/`0x29` authentication for motion, and store Dem evidence [Ref 7] (gap G-10).

#### 5.4.1 Block architecture

```mermaid
flowchart LR
  ZFL["ZCU-FL DoIP and CAN FD diagnostic router"] --> DCM["Dcm UDS L5 to L7 and Dem"]
  DCM --> SEC["0x27 SecurityAccess or 0x29 Authentication"]
  SEC --> GW["Hierarchical UDSonLIN 0x3C and 0x3D gateway"]
  GW --> LIN["DCU LIN commander schedule and NAD table"]
  LIN --> LEAF["Rear DCU and smart window leaf nodes"]
  LIN --> SUP["Schedule starvation and NAD collision watchdog"]
  SUP --> DEM["Dem DTC and freeze-frame"]
  DCM --> DEM
  DEM --> LOG["Security event forwarding to ECU-SY-SEC"]
```

Traces: `REQ-BODY-DOOR-045`, `REQ-BODY-WIN-008`, `REQ-DCMFL-DI-001`..`003`.

#### 5.4.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms supervision entry"] --> SESS["Diagnostic session and 0x3E alive"]
  SESS -->|"Yes"| AUTH["0x27 or 0x29 level sufficient"]
  AUTH -->|"No"| DENY["NRC 0x33 or 0x34, log event, no actuator motion"]
  AUTH -->|"Yes"| STAND["Standstill below 5 km/h and 30 s cap"]
  STAND -->|"No"| DENY
  STAND -->|"Yes"| NAD["Target leaf NAD unique in LDF"]
  NAD -->|"Collision or unknown"| FAULT["Reject, latch NAD DTC, hold safe state"]
  NAD -->|"Unique"| SEG["Segment 0x3C and await 0x3D within P2"]
  SEG --> TIMEOUT["Response received before P2"]
  TIMEOUT -->|"No"| FAULT
  TIMEOUT -->|"Yes"| PUBLISH["Return response and update Dem healing"]
  SESS -->|"No"| WATCH["LIN schedule starvation watchdog"]
  WATCH -->|"Starved"| FAULT
  WATCH -->|"Healthy"| PUBLISH
```

Traces: `REQ-BODY-DOOR-045`, `REQ-BODY-WIN-008`, `REQ-DCMFL-DI-002`.

#### 5.4.3 Interaction sequence (ZCU to front-left DCU to smart window leaf)

```mermaid
sequenceDiagram
  participant "Authorised Tester" as TST
  participant "ZCU-FL" as ZFL
  participant "SWC-DCMFL-DIAG" as DIAG
  participant "Smart Window Leaf Node" as LEAF
  participant "Dem and Dcm" as DEM
  TST->>ZFL: "UDS 0x27 SecurityAccess and 0x22 DID for leaf NAD"
  ZFL->>DIAG: "Authenticated routed request over CAN FD"
  DIAG->>LEAF: "0x3C master request segment with leaf NAD"
  LEAF-->>DIAG: "0x3D slave response with classic checksum"
  DIAG-->>ZFL: "Aggregated positive response"
  ZFL-->>TST: "UDS 0x22 DID data"
  DIAG->>DEM: "Dem event on segmentation timeout or NAD collision"
```

Traces: `REQ-BODY-WIN-008`, `REQ-BODY-DOOR-045`, `REQ-DCMFL-DI-002`; `0x3C` go-to-sleep uses first data byte `0x00` [Ref 7].

#### 5.4.4 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Routed UDS requests from `ZCU-FL`, `0x3D` LIN responses, NAD/LDF table, local actuator fault flags, SecOC/E2E status. |
| **Outputs** | `0x3C` LIN diagnostic frames and go-to-sleep, UDS responses to `ZCU-FL`, Dem events/snapshots, security event records. |
| **Scheduling** | 10 ms cyclic supervision; `CanTp`/`LinTp` segmentation and 150 ms/300 ms timeouts *(illustrative)*; Dcm P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)* [Ref 7]. |
| **Calibration** | NAD table (`0x01`–`0x7D` physical, `0x7E` functional single-frame, `0x7F` broadcast, `0x00` go-to-sleep), starvation timeout, healing cycles *(illustrative 40)*, diagnostic motion cap *(illustrative 30 s and 5 km/h)* [Ref 5, Ref 7]. |
| **Failure modes / DTC / UDS** | LIN timeout `U0140` *(illustrative)*; NAD collision `B2210-09` *(illustrative)*; gateway starvation `B2210-10` *(illustrative)*; unauthenticated override `U0100` *(illustrative)*; `0x19`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x14` [Ref 7]. |

---

### 5.5 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define DCMFL_ENABLE_OK        UINT16_C(0xA55Cu)
#define DCMFL_ENABLE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  hall_valid;
    uint8_t  current_valid;
} DcmFl_SafetyEnableType;

static DcmFl_SafetyEnableType g_dcmfl_enable = {
    DCMFL_ENABLE_OK, DCMFL_ENABLE_INVERSE, 0u, 0u, 0u, 0u
};

uint8_t DcmFl_IsSafeEnableValid(const DcmFl_SafetyEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == DCMFL_ENABLE_OK) &&
        (p->inverse == DCMFL_ENABLE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->hall_valid == 1u) && (p->current_valid == 1u)) {
        ret = 1u;
    }
    return ret;
}
/* On any failed E2E/SecOC check or Hall/current plausibility fault:
   never assert the dual-inverted H-bridge enable, cut motor, inhibit
   one-touch-up and global close, and call Dem_SetEventStatus. */
```

Traces: `REQ-DCMFL-SF-002`, `REQ-DCMFL-SF-003`, `REQ-DCMFL-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Latch plausibility contradiction / bounce | Half/full/ratchet debounce and plausibility | Hold `AJAR_UNKNOWN`, suppress auto-lock | `B2210-01`, `U0140` | `0x19` snapshot | `REQ-BODY-DOOR-037` |
| Soft-close cinch stall / timeout | Actuator current and full-latch switch | Cut cinch motor, inhibit soft close | `B2210-02`, `B2210-03` | `0x19`, `0x14` | `REQ-BODY-DOOR-004` |
| Window pinch / obstacle | Current slope, Hall and pinch strip | Reverse within ≤100 ms *(assumption)*, ≥50/125 mm reopening | `B2210-04` | `0x19`, `0x31` normalisation | `REQ-DCMFL-FN-002` |
| Hall stuck / motor open or short | Independent Hall-current plausibility and HSD sense | Motor off, inhibit auto-up and global close | `B2210-05`, `B2210-06` | `0x19`, `0x14` | `REQ-DCMFL-SF-003` |
| Thermal overload / fold obstruction | I2t model and fold current | Cut affected output, cooldown before retry | `B2210-07`, `B2220-01` | `0x22` temperature DID | `REQ-DCMFL-EN-003` |
| SecOC replay / E2E mismatch | Freshness counter + MAC / RTE E2EXf | Reject PDU, hold last safe state, log event | `U0100` | `0x19`, `0x27` gate for writes | `REQ-DCMFL-SE-001` |
| Front-drives-rear UDSonLIN NAD collision | Commander schedule and NAD watchdog | Reject request, hold latches and motor off | `B2210-09`, `B2210-10` | UDSonLIN `0x3C`/`0x3D`, `0x19` | `REQ-DCMFL-DI-002` |

---

## Reality Cross-Check

- **Persistent metal DCU and smart edge nodes (G-02).** Dedicated front-door DCUs remain widespread for window lift with anti-pinch, central locking, child lock, mirrors and door-zone lighting; door-zone ICs combine CAN FD + LIN transceivers and H-bridges, and production front-door implementations can split window lift into a *separate smart motor edge node* with a local MCU on LIN or CAN [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. `ECU-BD-DCM-FL` is therefore a physical edge control unit coordinated by `ZCU-FL`, not a pure ZCU software partition; where fitted it may itself be LIN master toward `ECU-BD-DCM-RL` or smart window nodes.
- **Published ASIL A power-window HARA (G-03).** Public ISO 26262 literature classifies "avoid unintended closing" at **ASIL A**, with CRC + counter on CAN requests giving 99 % diagnostic coverage [Ref 9]; catalogue ASIL-B is *(illustrative)* pending OEM HARA, and UN R21 / FMVSS 118 / GB 11552 are performance regulations, not ASIL assignments.
- **Regulatory reversal travel and scope.** UN R21 para 5.8.3.1 and GB 11552 para 4.8.3.1 require reversal before 100 N in 4–200 mm and ≥200 mm rod clearance, initial position or ≥50 mm more open [Ref 2, Ref 3]; FMVSS 118 S5.1/S5.2 stops and reverses before 100 N on the specified test rods and opens to initial position, ≥125 mm more open or 200 mm rod clearance [Ref 4]; FMVSS 118 explicitly does **not** apply to power liftgates [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-04.
- **SOTIF and bump-vs-pinch.** QC/T 1210-2024 requires road-bump versus pinch discrimination across 9–16 V and −30 °C to +80 °C [Ref 4]; ISO 21448:2022 addresses intended-functionality misclassification even where ISO 26262 mechanisms are sound [Ref 8].
- **Hierarchical UDSonLIN gateway (G-10).** ISO 14229-7 defines `0x3C`/`0x3D` with classic checksum, NAD `0x00` go-to-sleep, `0x01`–`0x7D` physical, `0x7E` functional single-frame, `0x7F` broadcast, and requires the LIN master to handle signal-based slave faults and act as diagnostic application gateway; where this DCU commands leaf nodes, `ZCU-FL` routes DoIP/UDS to this DCU rather than to every leaf NAD [Ref 7].
- **AUTOSAR mechanism precision and UDS correction.** E2EXf is RTE-invoked and its return code must be evaluated by the SWC; SecOC integrates at PduR with CSM/Freshness Manager; Dcm is OSI layers 5–7 [Ref 6]. `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI) in ISO 14229-1:2026 — correcting the 01c D4 label [Ref 7].
- **Electrical scope.** ISO 16750-2:2023 excludes EMC [Ref 11]; LV 124 Part I covers 12 V electrical tests but is not an EMC standard [Ref 12]; 24 V `VAR-CVAN-001` code E limits must not be inferred from 12 V qualification.
- **Open calibration ledger.** OEM HARA to confirm ASIL A vs B and FTTI from measured 100 N / 4–200 mm traces; pinch current/Hall/strip thresholds and bump discrimination over temperature and voltage; reversal travel market matrix; µA sleep budget and E-19 exemption; private LIN schedules and hierarchical NAD map; SecOC key/freshness provisioning; production DIDs/RIDs/DTCs; ZCU↔DCU↔leaf diagnostic timing; UN R156 01 series RXSWIN scope and mechanical release verification.

---

## References

1. EUR-Lex / UNECE. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements (100 N, 200 mm rod, 50 mm reopen)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) and [UN R21 Rev.2/Amend.4](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) (accessed 2026-12-26).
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

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [Door Control aggregate dossier](./ecu-bd-door.md) · [Body Control Module dossier](./ecu-bd-bcm.md) · [OTA dossier](./ecu-sy-ota.md).

