# ECU-BD-DCM-RL ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-rl.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-rl.md).

# ECU-BD-DCM-RL — Door Control Module — Rear Left: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-DCM-RL` · **Canonical name:** Door Control Module — Rear Left · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `WEB-B`, hosted in `ZCU-RL`, `S32K3` SoC class, LIN + CAN FD, ASIL-B *(illustrative pending OEM HARA)*, placement `ZCU` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [sibling DCM-FR dossier](./ecu-bd-dcm-fr.md).

**Evidence convention.** Every numeric value is tied to a cited URL in [References](#references) (all accessed 2026-12-26) or explicitly marked *(illustrative)* / *(assumption)*. ASIL-B is the catalogue allocation, not a certified rating; published power-window HARA literature finds ASIL A for "avoid unintended closing" [Ref 11], so OEM HARA must confirm the final ASIL. DTC hex codes, NADs, LDF slots, task periods and current thresholds are *(illustrative)* unless quoted from a standard.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-DCM-RL` is the **rear-left door control function**: a logical ECU deployed as a rear-door smart edge node / `ZCU-RL` I/O island with local H-bridges, latch switches, Hall/current sensing and child-lock feedback [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1, G-02. Unlike the front corners, it has **no mirror fold channel** and adds a mechanical/electrical **rear door child lock** with independent interior handle inhibit and driver-controlled **window lockout**, plus participation in **front-drives-rear LIN** topology where a front door DCU or `ZCU-RL` acts as commander toward rear leaf NADs [Ref 14, Ref 15].

1. **Boot and normalisation.** HSM-verified A/B image boots AUTOSAR CP R24-11. `SWC-DCMRL-WIN` restores Hall end-stop normalisation from CRC-protected double-buffered NVM; corrupt or absent data forces `WIN_UNNORMALISED`, disabling one-touch and global close while keeping anti-pinch active for any permitted motion *(assumption)*.
2. **Authority and message validation.** CAN FD command I-PDUs from `ECU-BD-BCM` / `ECU-BD-DCM-FL` are verified by SecOC (MAC + freshness) at PduR and E2EXf (CRC/counter/Data-ID) at RTE [Ref 2, Ref 3]. Rear LIN responder frames carry payload counter + enhanced checksum; `CrashUnlockReq` from `ECU-CH-SRS` carries independent E2E and outranks comfort authentication [D4 derivation](../domains/04-body-comfort-lighting.md) §5.9.
3. **Latch, ajar and child lock.** `SWC-DCMRL-LATCH` samples primary/secondary latch switches, child-lock mechanism feedback and interior/exterior handle inputs (20 ms debounce *(illustrative)*), drives bounded lock/unlock actuation, and reports `AJAR`, `AJAR_UNKNOWN`, `LOCKED` and `CHILDLOCK_ACTIVE`; an engaged child lock is **never bypassed by crash unlock** (`REQ-BODY-DOOR-023`, `REQ-BODY-DOOR-028`).
4. **Local anti-pinch loop.** Rear-left window close runs in a 5 ms safety task inside the door I/O island: current + Hall edge-rate plausibility and end-of-travel signature trigger hardware H-bridge cut-off and reversal within FHTI <= 200 ms *(illustrative)*, independent of Ethernet and `HPC-CENTRAL` [Ref 9, Ref 10, Ref 11, Ref 12].
5. **Window lockout subordination.** Driver-controlled window lockout rejects rear local switch requests while keeping driver master control and **never overriding auto-reverse** (UN R21 5.8.4.2; `REQ-BODY-WIN-005`); lockout state is restored after power cycle from CRC-checked NVM *(assumption)*.
6. **Hierarchical diagnostics.** `SWC-DCMRL-DIAG` acts as UDSonLIN responder on `0x3C`/`0x3D` with a unique rear-left NAD; where the front-drives-rear topology routes through a front DCU as LIN commander, `ZCU-RL` routes DoIP/UDS to that DCU as diagnostic gateway rather than to every rear leaf NAD directly [Ref 5, Ref 6, D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-10].
7. **Sleep, wake and shedding.** LIN dominant wake pulse (250 us–5 ms, normative [Ref 7]) and local switch matrix qualify in the SBC; parked supply target < 100 uA at 12 V *(sourced target)* [Ref 13]; crank dip sheds non-safety comfort while retaining latch state, child-lock state and anti-pinch validity.

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-DCM-RL` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional / local safety island.** Anti-pinch reversal and H-bridge cut-off stay local in the rear-left door node with FHTI <= 200 ms *(illustrative)* [D4 derivation](../domains/04-body-comfort-lighting.md) §1, G-03. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Rear-left H-bridges, latch/child-lock switches, current/Hall conditioning and LIN responder/commander channel sit near the harness in `ZCU-RL` / rear door edge node [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; 2-DCU / 4-DCU and front-drives-rear topologies are production-real [Ref 14, Ref 15]. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Global close choreography and OTA campaign control stay on `HPC-CENTRAL`; rear-left module executes authenticated commands and holds last safe state on timeout. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** `ZCU-RL` reset cannot hot-swap rear-left motor power stages to `ZCU-RR` without duplicated H-bridges; latch and child-lock state are mirrored as logic [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy rear door ECU binaries may persist on CAN FD during phased migration; no new DCM-RL function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-RL` I/O island with persistent rear-left door electronics; LIN responder to front commander or `ZCU-RL` commander to rear leaf nodes per variant [catalogue baseline; Ref 14, Ref 15]. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep safety core and SBC watchdog *(assumption)*; rear door-zone ICs support LIN/CAN and H-bridges with front-drives-rear [Ref 15]. |
| **Software stack** | AUTOSAR CP R24-11: Application SWCs → RTE → `Com`, `PduR`, `CanIf`, `LinIf`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm`, `Dem`, `NvM`, `WdgM`, `FiM` → MCAL `Mcu`, `Fls`, `Can`, `Lin`, `Adc`, `Dio`, `Pwm`, `Gpt` [Ref 1, Ref 2, Ref 3, Ref 4]. |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian unless contract states otherwise) with SecOC + E2EXf; LIN 2.2A / ISO 17987 1–20 kbit/s (19.2 kbit/s typical), 1–8 bytes, enhanced checksum for signal frames and classic checksum for `0x3C`/`0x3D` [Ref 5, Ref 6, Ref 7]; physical NAD 0x01–0x7D, go-to-sleep 0x00, functional 0x7E single-frame only [Ref 5]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, load dump test A or B per vehicle architecture [Ref 8]; anti-pinch validity window 9–16 V and −30 °C to +80 °C per QC/T 1210-2024 [Ref 12]. |
| **Quiescent / output current** | Target < 100 uA per 12 V ECU parked *(sourced target)* [Ref 13]; LV 124 E-19 <= 0.1 mA averaged over 12 h at `T <= 40 °C` (<= 0.2 mA above +40 °C) for wake-capable KL30 supply [Ref 16]; E-22 outputs withstand >= 3× nominal for 30 min at `Tmax` [Ref 16]. The 01c < 1–2 mA per-module assumption is superseded [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. |
| **Thermal / EMC** | H-bridge junction derate at 110 °C and cut-off at 125 °C *(illustrative)* plus motor I2t model; ISO 16750-2 excludes EMC [Ref 8], so emissions/immunity are qualified under CISPR 25, ISO 11452 and UN R10 [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for pinch protection and crash unlock; ASIL A candidate from published power-window HARA [Ref 11]; ISO/SAE 21434 TARA-driven SecOC freshness, diagnostic authentication and HSM key storage *(assumption)* [Ref 3, Ref 17]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-DCM-RL` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Manual rear window or no rear power window; child lock retained; 2-DCU front-drives-rear | `SWC-DCMRL-WIN` disabled by configuration gate; `SWC-DCMRL-LATCH` and child lock active |
| `VAR-PSUV-001` (premium SUV) | Power rear windows with one-touch and anti-pinch, electric child lock, 4-DCU topology | Full `SWC-DCMRL-WIN` anti-pinch learning and `SWC-DCMRL-DIAG` UDSonLIN gateway |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, reinforced rear latch duty, window lockout mandatory, simplified comfort | 24 V eFuse trip curve, ISO 16750-2 code E qualification, retained child-lock and anti-pinch |

### 1.5 Diagram — logical and physical rear-left door topology

```mermaid
flowchart LR
  HPC["HPC-CENTRAL comfort policy"] -->|"1000BASE-T1 SOME-IP"| ZRL["ZCU-RL and DCM-RL I/O island"]
  BCM["ECU-BD-BCM and ECU-BD-DCM-FL commander"] -->|"CAN FD or LIN front drives rear"| ZRL
  SRS["ECU-CH-SRS crash signal"] -->|"CAN FD independent E2E"| ZRL
  ZRL --> LATCH["Rear-left latch lock and child-lock switches"]
  ZRL --> WIN["Rear-left window H-bridge Hall and current"]
  ZRL -->|"LIN responder or leaf commander"| LEAF["Rear-left smart window and leaf NADs"]
  LEAF -->|"0x3C and 0x3D UDSonLIN"| ZRL
  ZRL -->|"DoorStatus ChildLockState WinPos"| BCM
```

### 1.6 Diagram — power path, local safety loop and redundancy boundary

```mermaid
flowchart TB
  KL30["KL30 battery feed"] --> EFUSE["eFuse and rear door power distribution"]
  EFUSE --> SBC["SBC watchdog and LIN wake qualification"]
  SBC --> MCU["S32K3 MCU 5 ms safety task"]
  MCU -->|"Dual-inverted enable"| HB["Window and lock H-bridges"]
  KL30 --> HB
  SHUNT["Current shunt Hall edges and end-stop"] -->|"Independent hardware comparator"| CUT["Hardware H-bridge cut-off"]
  SHUNT -->|"ADC and GPT acquisition"| MCU
  MCU -->|"Reversal command within FHTI"| HB
  CUT --> HB
  CHILD["Mechanical child-lock feedback"] -->|"Independent interior release inhibit"| MCU
  ZRR["ZCU-RR peer logic mirror"] -.->|"Logic state only no I/O swap"| MCU
  SRS -->|"CrashUnlockReq with child-lock respect"| MCU
```

Traces: `REQ-BD-SF-002`, `REQ-BD-EN-005`, `REQ-BODY-DOOR-023`, `REQ-BODY-WIN-005`.

---

## 2. Use-Case Catalogue (6 `UC-DCMRL-*`)

All ASIL tags, debounce values and budgets are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-DCMRL-01` | Rear-left lock/unlock with ajar veto | `DDM_LockCmd` with valid SecOC + E2E; KL30 present | `SWC-DCMRL-LATCH` | QM policy, ASIL A local veto | Bounded 350 ms lock drive, `LOCKED` / `VETO_AJAR` reported within 300 ms | `UC-BD-01`, `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-014` |
| `UC-DCMRL-02` | Rear-left one-touch close with anti-pinch | Rear switch or authenticated global close, driver window lockout inactive, normalised | `SWC-DCMRL-WIN` | ASIL-B *(illustrative; HARA candidate ASIL A)* | Stop and reverse before 100 N in 4–200 mm; reopen >= 50 mm UN R21 or >= 125 mm FMVSS 118 | `UC-BD-02`, `REQ-BODY-WIN-002` |
| `UC-DCMRL-03` | Rear child lock and window lockout | Mechanical/electrical child-lock switch or driver window lockout switch | `SWC-DCMRL-LATCH`, `SWC-DCMRL-WIN` | QM / ASIL-B child containment *(illustrative)* | Interior handle inoperative while exterior handle works when unlocked; rear window switches inhibited, anti-pinch never overridden | `REQ-BODY-DOOR-003`, `REQ-BODY-DOOR-023`, `REQ-BODY-WIN-005` |
| `UC-DCMRL-04` | Crash unlock respecting engaged child lock | E2E-valid `CrashUnlockReq` from `ECU-CH-SRS` | `SWC-DCMRL-LATCH`, `SWC-DCMRL-WIN` | ASIL-B escape path *(illustrative)* | Unlock non-child-locked latch, inhibit window close; never bypass engaged child lock | `UC-BD-10`, `REQ-BODY-DOOR-028`, `REQ-BODY-DOOR-023` |
| `UC-DCMRL-05` | Front-drives-rear LIN and UDSonLIN service | Authorised tester via DoIP/CAN FD and rear-left NAD | `SWC-DCMRL-DIAG` | QM / security-critical | `0x3C`/`0x3D` segmented transport, `0x27`/`0x29` gate for `0x2E`/`0x31`, starvation detection | `UC-BD-12`, `REQ-BD-DI-002`, `REQ-BODY-WIN-008` |
| `UC-DCMRL-06` | Parked µA sleep, LIN wake and cold-crank recovery | Terminal 15 OFF, LIN wake pulse 250 us–5 ms or crank dip | `SWC-DCMRL-DIAG`, `SWC-DCMRL-WIN` | QM / ASIL-B state retention | < 100 uA parked *(sourced target)*, no unplanned wake, inhibit auto-up below 9 V and resync after recovery | `UC-BD-11`, `REQ-BODY-WIN-010`, `REQ-BODY-DOOR-026` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-DCMRL-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*` and `SCN-BODY-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMRL-FN-001` | SWE.1 | `**Implements**:` `REQ-BODY-WIN-002`, `REQ-BODY-WIN-005` — while closing the rear-left window under manual, one-touch or global close, the module shall stop and reverse before squeezing force reaches 100 N in the 4–200 mm zone, reopening to initial position, >= 50 mm (UN R21) or >= 125 mm / 200 mm rod clearance (FMVSS 118); driver window lockout shall inhibit rear switches but shall **not** override auto-reverse [Ref 9, Ref 10, Ref 11, Ref 12]. | Normative pinch protection plus regulatory child safety. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-WIN-001`, `REQ-BODY-WIN-005`, `UC-BD-02`, `UC-BD-03` | Bench force-rod test, HIL lockout vs pinch matrix, vehicle witness | `UC-DCMRL-02`, `UC-DCMRL-03` |
| `REQ-DCMRL-FN-002` | SWE.1 | Rear child lock shall keep the interior door-handle release inoperative for the rear-left door while engaged, shall operate independently of central locking, shall keep the exterior handle effective whenever the door is unlocked, and shall report confirmed child-lock state [Ref 12]. | UN R11 6.3.2 / 49 CFR 571.206 S4.3.1 child-protection requirement. | QM / P0 | `REQ-BODY-DOOR-003`, `REQ-BODY-DOOR-023` | Bench mechanical/electrical check and HIL state feedback test | `UC-DCMRL-03` |
| `REQ-DCMRL-FN-003` | SYS.1 | On E2E-valid `CrashUnlockReq`, the module shall bypass comfort authentication, unlock the rear-left latch and inhibit closing motion, but shall **never** bypass an engaged child lock, holding the unlock request until confirmed or calibrated timeout [Ref 3, Ref 12]. | Post-crash escape without defeating child containment. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-DOOR-028`, `REQ-BODY-DOOR-023`, `REQ-BD-FN-004` | Crash-signal HIL with child lock both engaged and disengaged | `UC-DCMRL-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMRL-PT-001` | SYS.2 | Detection-to-reversal-command shall complete within 100 ms *(assumption)* and the full local anti-pinch reaction interval (FHTI) within <= 200 ms *(illustrative)* inside the rear-left door I/O island, with no dependence on `HPC-CENTRAL` or Ethernet availability; child-lock state shall be static during power transitions. | Keep pinch reaction bounded and local to the actuator. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-WIN-002`, `REQ-BD-PT-001`, `HAZ-BD-001` | HIL worst-case latency with Ethernet severed and bench force trace | `UC-DCMRL-02` |
| `REQ-DCMRL-PT-002` | SWE.2 | `SWC-DCMRL-WIN` shall run in a 5 ms cyclic safety task, `SWC-DCMRL-LATCH` in a 10 ms task and `SWC-DCMRL-DIAG` in a 10 ms task with WCET <= 30 % of each period *(illustrative)*; LIN 2.2A 19.2 kbit/s typical within 1–20 kbit/s, 20–100 ms slots and 150 ms frame timeout *(illustrative)* [Ref 5, Ref 7]. | Deterministic isolation of safety-relevant runnables. | ASIL-B *(illustrative)* / P1 | `REQ-BD-PT-002`, `REQ-BD-PT-003`, `REQ-BODY-WIN-009` | WCET measurement, LDF static audit and bus schedule trace | `UC-DCMRL-01`, `UC-DCMRL-05` |
| `REQ-DCMRL-PT-003` | NFR | Door-RL-attributable parked current shall meet < 100 uA at 12 V *(sourced target)* [Ref 13] and LV 124 E-19 <= 0.1 mA averaged over 12 h at `T <= 40 °C` (<= 0.2 mA above +40 °C) for wake-capable KL30 supply [Ref 16]. | Prevent battery discharge during parking. | QM / P2 | `REQ-BODY-DOOR-026`, `REQ-BD-PT-004` | E-19 closed-circuit bench measurement after 2 h and 12 h soak | `UC-DCMRL-06` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMRL-SF-001` | SYS.1 | Safety Goal: prevent pinch/trap injury during rear-left powered closing and preserve emergency unlock under single-point faults; ASIL determined by OEM HARA, catalogue allocation ASIL-B *(illustrative)*, published HARA literature indicates ASIL A for unintended closing [Ref 11]. | ISO 26262 concept-phase safety goal from severity, exposure and controllability. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-001`, `HAZ-BD-001`, `REQ-BODY-WIN-002` | HARA review, FTA and FMEDA sign-off | `UC-DCMRL-02`, `UC-DCMRL-04` |
| `REQ-DCMRL-SF-002` | SYS.2 | TSR: dual-channel plausibility of motor current and Hall feedback shall trigger independent hardware H-bridge cut-off and reversal within FHTI <= 200 ms *(illustrative)*; dual-inverted enables and SBC watchdog supervise the output path; safe state = motor off, latch mechanically operable, child-lock state unchanged [D4 derivation](../domains/04-body-comfort-lighting.md) §5.2. | Single-sensor stuck-at or software fault must not defeat anti-pinch. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-002`, `REQ-BODY-WIN-007`, `REQ-BODY-DOOR-009` | Fault injection on current shunt, Hall, eFuse and watchdog | `UC-DCMRL-02`, `UC-DCMRL-06` |
| `REQ-DCMRL-SF-003` | SWE.1 | SSR: on E2E/SecOC rejection, supply below 9 V *(illustrative)*, Hall fault, window-lockout contradiction or LIN timeout (150 ms *(illustrative)* / 300 ms per `REQ-BODY-WIN-009`), the module shall de-energise affected motion outputs, inhibit one-touch and global close, keep anti-pinch valid for permitted motion, hold last safe latch/child-lock state and report Dem immediately. | Fail-safe rather than fail-dangerous on sensor, supply and communication loss; ISO 26262-9 FFI with QM comfort runnables. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-WIN-007`, `REQ-BODY-WIN-010`, `REQ-BODY-DOOR-009`, `REQ-BD-SF-003` | Unit fault injection and integration HIL | `UC-DCMRL-02`, `UC-DCMRL-03`, `UC-DCMRL-06` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMRL-SE-001` | SYS.2 | `DDM_LockCmd`, `ChildLockCmd` and `WinCmd` I-PDUs shall carry SecOC MAC + freshness value at PduR and E2EXf CRC/counter/Data-ID at RTE; replay, MAC mismatch or freshness rollback shall be rejected and logged without changing door or child-lock state [Ref 2, Ref 3]. | Child-lock spoofing and illegal remote close are attack surfaces. | Security P1 *(assumption)* | `REQ-BODY-DOOR-010`, `REQ-BD-SE-002` | SecOC negative test with replayed and stale PDUs | `UC-DCMRL-01`, `UC-DCMRL-03` |
| `REQ-DCMRL-SE-002` | SWE.1 | Protected UDS writes to pinch thresholds, NAD tables, child-lock configuration and actuator-control `0x2F` shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM storage with anti-rollback counter [Ref 4, Ref 17]. | Block unauthorised calibration and physical actuation via diagnostics. | Security P1 *(assumption)* | `REQ-BODY-DOOR-010`, `REQ-BD-SE-003`, `REQ-BODY-WIN-008` | UDS authentication bypass test and signed-rollback test | `UC-DCMRL-05` |
| `REQ-DCMRL-SE-003` | SWE.2 | The module shall reject duplicate LIN NAD responses, unauthenticated UDSonLIN writes and unauthenticated SOME/IP service offers; security events shall be forwarded to `ECU-SY-SEC` without exporting key material. | Bound diagnostic and service attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004`, `REQ-BODY-DOOR-021` | Fuzz test on UDSonLIN, CAN FD and diagnostic gateway | `UC-DCMRL-05` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMRL-DI-001` | SYS.2 | The rear-left door function shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` layers 5–7 and `Dem` event storage; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 4, Ref 6]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BODY-WIN-008`, `REQ-BODY-DOOR-025`, `REQ-BD-DI-001` | UDS conformance suite and timing measurement | `UC-DCMRL-05` |
| `REQ-DCMRL-DI-002` | SWE.2 | UDSonLIN segmented transport shall use `0x3C` Master Request and `0x3D` Slave Response with classic checksum, physical NAD 0x01–0x7D, go-to-sleep NAD 0x00 and functional NAD 0x7E single frame only; where a front DCU commands rear NADs, `ZCU-RL` shall route DoIP/UDS to that DCU as diagnostic gateway and each commander shall detect schedule starvation [Ref 5, Ref 6, D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-10]. | Reach rear leaf nodes behind hierarchical LIN gateways. | QM / P1 | `REQ-BD-DI-002`, `REQ-BODY-WIN-009` | Multi-frame ZCU-to-front-DCU-to-RL gateway and starvation test | `UC-DCMRL-05` |
| `REQ-DCMRL-DI-003` | SWE.3 | DTCs shall store snapshot of battery voltage, ambient/junction temperature, motor current, Hall position, latch and child-lock state and LIN node state for pinch reversal count, stall, open/short load, child-lock switch contradiction, `U0140` lost communication and SecOC anomaly *(DTC hex codes illustrative)*; `0x31` shall cover window normalisation and anti-pinch learning with checksummed NVM result [Ref 4, Ref 6]. | Traceable diagnosis and EOL calibration. | QM / ASIL-B *(illustrative)* / P2 | `REQ-BODY-WIN-008`, `REQ-BODY-DOOR-008`, `REQ-BD-DI-003`, `REQ-BD-DI-004` | Fault injection plus `0x19` snapshot readback and `0x31` EOL run | `UC-DCMRL-02`, `UC-DCMRL-03`, `UC-DCMRL-05` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMRL-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and gate absent power-window outputs at a configuration gate rather than by unconditional branching; invalid CRC defaults to safe coding with child-lock state preserved. | One binary across variants with deterministic safe fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix and NVM CRC corruption test | `UC-DCMRL-03` |
| `REQ-DCMRL-CF-002` | SWE.2 | LDF, NAD tables and commander/responder roles shall be generated from the canonical D4 topology with unique NAD per responder; front-drives-rear responder/commander role is a configuration option, not a source fork [Ref 5, Ref 7]. | Avoid frame collision and diagnostic mis-addressing. | QM / P1 | `REQ-BD-CF-002`, `REQ-BODY-WIN-009` | LDF static audit and bus trace | `UC-DCMRL-05` |
| `REQ-DCMRL-CF-003` | SWE.3 | Market coding shall select UN R21 / GB 11552 >= 50 mm or FMVSS 118 S5.2 >= 125 mm / 200 mm rod clearance reversal travel by data [Ref 9, Ref 10, Ref 12]; 24 V `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 8]. | Regulatory compliance by configuration without forking safety mechanisms. | ASIL-B *(illustrative)* / P1 | `REQ-BODY-WIN-002`, `REQ-BD-CF-003` | Market-coding regression and 24 V bench test | `UC-DCMRL-02` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMRL-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 little-endian payloads unless a service contract states otherwise, with `E2EXf` via RTE and SecOC MAC + freshness on lock, child-lock and window commands [Ref 2, Ref 3]. | Interoperable, tamper-evident zone communication. | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-DCMRL-01`, `UC-DCMRL-04` |
| `REQ-DCMRL-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with protected identifier, enhanced checksum for 2.x responders and payload counter on motion/lock frames *(illustrative)*; diagnostic frames `0x3C`/`0x3D` always use classic checksum [Ref 5, Ref 7]. | Detect corrupted or stale LIN data. | ASIL-B *(illustrative)* / P1 | `REQ-BODY-WIN-009`, `REQ-BD-IF-003` | LIN conformance and checksum/counter fault injection | `UC-DCMRL-01`, `UC-DCMRL-05` |
| `REQ-DCMRL-IF-003` | SWE.1 | `DoorStatus`, `ChildLockState`, `WindowLockoutState`, `WinPos` and `PinchEvent` shall publish on CAN FD with E2E Profile 1/2 and event/20–100 ms cycles; `CrashUnlockReq` carries independent E2E and top priority over comfort authentication; timeout 300 ms *(illustrative)* holds last safe state [Ref 3]. | Preserve safe state on service loss and crash dominance. | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-004`, `REQ-BODY-DOOR-007`, `REQ-BODY-DOOR-023` | Network fault injection and E2E status check | `UC-DCMRL-03`, `UC-DCMRL-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMRL-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start and load dump test A or B per vehicle architecture; 24 V variant uses code E 10–32 V [Ref 8]; anti-pinch validity shall be guaranteed over QC/T 1210-2024 9–16 V and −30 °C to +80 °C [Ref 12]. | Electrical stress survival without unsafe window motion. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-WIN-010`, `REQ-BD-EN-001` | ISO 16750-2 and QC/T 1210-2024 lab qualification | `UC-DCMRL-02`, `UC-DCMRL-06` |
| `REQ-DCMRL-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 Part I E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 16]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 8]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC chamber reports | `UC-DCMRL-06` |
| `REQ-DCMRL-EN-003` | HWE | H-bridges and lock drivers shall derate on junction-temperature rise and cut back before thermal shutdown *(110 °C derate / 125 °C cut-off illustrative)*, implement motor I2t protection, and survive LV 124 E-22 3× nominal for 30 min at `Tmax` [Ref 16]. | Prevent thermal damage and loss of pinch protection. | ASIL-B *(illustrative)* / P1 | `REQ-BODY-WIN-006`, `REQ-BD-EN-003` | Thermal chamber load test and eFuse trip measurement | `UC-DCMRL-02` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement and gate relation | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-DCMRL-001` | `**Implements**:` `DOM-BD-001` — D4 domain intent for rear-left access, child protection, anti-pinch, µA parked sleep and diagnostics | `ATP-DCMRL-001` (Acceptance Test Plan) | Vehicle-level UN R11, UN R21, FMVSS 206/118, GB 11552 acceptance | `REQ-DCMRL-FN-001`..`003` | **Status**: Approved |
| `SYS.1` | `SYS1-DCMRL-001` | `**Implements**:` `SYS1-BD-001` — vehicle safety goal: pinch <= 100 N in 4–200 mm [Ref 9, Ref 10], child containment and crash unlock | `ATP-DCMRL-002` (Vehicle Acceptance) | HARA validation, force-rod bench witness, child-lock and escape test | `REQ-DCMRL-FN-001`, `REQ-DCMRL-FN-003`, `REQ-DCMRL-SF-001` | **Status**: Approved |
| `HAZ` | `HAZ-DCMRL-001` | `**Implements**:` `HAZ-BD-001` — HARA / FTA / FMEA for unintended close, pinch sensor stuck-at, child-lock contradiction and ajar veto | `ATP-DCMRL-002`, `STP-DCMRL-001` | ISO 26262 hazard review, FMEDA, ASIL A vs B confirmation [Ref 11] | `REQ-DCMRL-SF-001`..`003` | **Status**: Approved |
| `SYS.2` | `SYS2-DCMRL-001` | `**Implements**:` `HAZ-DCMRL-001`, `SYS2-BD-001` — allocation to `ZCU-RL`, CAN FD + LIN, FHTI <= 200 ms *(illustrative)*, SecOC/E2EXf, G2 + G1 | `STP-DCMRL-001` (System Test Plan) | HIL network fault injection, FHTI timing, front-drives-rear gateway, crank dips | `REQ-DCMRL-PT-001`, `REQ-DCMRL-SF-002`, `REQ-DCMRL-IF-001` | **Status**: Approved |
| `HWE` | `HWE-DCMRL-001` | `**Implements**:` `SYS2-DCMRL-001` — dual H-bridges, shunt/Hall conditioning, independent comparator cut-off, child-lock switch interface, SBC watchdog, LV 124 / ISO 16750-2 limits | `STP-DCMRL-002` (Hardware Integration Test) | Bench short circuit, E-19/E-22, thermal derate, child-lock mechanical check | `REQ-DCMRL-EN-001`..`003`, `REQ-DCMRL-PT-003` | **Status**: Approved |
| `SWE.1` | `SWE1-DCMRL-001` | `**Implements**:` `SWE1-BD-001` — software safety/security requirements, dual-inverted enables, E2E return-code evaluation, crash/child-lock priority, FFI | `ITP-DCMRL-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism and diagnostic verification | `REQ-DCMRL-SF-003`, `REQ-DCMRL-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-DCMRL-001` | `**Implements**:` `SWE1-DCMRL-001` — AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 5/10 ms scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..4] | `ITP-DCMRL-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-DCMRL-PT-002`, `REQ-DCMRL-DI-002`, `REQ-DCMRL-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-DCMRL-001` | `**Implements**:` `SWE2-DCMRL-001` — module design: per-SWC state machines, 20 ms debounce, child-lock plausibility, pinch estimator, bounded actuation | `UTP-DCMRL-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-DCMRL-DI-003`, `REQ-DCMRL-CF-003`, `REQ-DCMRL-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-DCMRL-001` | `**Implements**:` `SWE3-DCMRL-001` — static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted enable word, Dem call and child-lock veto check | `UTP-DCMRL-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-DCMRL-SF-002`, `REQ-DCMRL-SE-002`, `REQ-DCMRL-FN-003` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-DCMRL-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-DCMRL-001`/`002`, `HAZ-DCMRL-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-DCMRL-001`, `STP-DCMRL-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-DCMRL-001` | HARA / FTA / FMEA for pinch, latch and child lock | Feeds `SYS1-DCMRL-001` Safety Goal and `SYS2-DCMRL-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-DCMRL-001`, `ITP-DCMRL-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-DCMRL-001`, `UTP-DCMRL-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-DCMRL-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `HAZ` <-> `SYS.2` <-> `HWE` <-> `SWE.1`..`SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.3 Diagram — child lock, anti-pinch and crash-unlock interaction

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "ECU-CH-SRS" as SRS
  participant "SWC-DCMRL-LATCH" as LATCH
  participant "SWC-DCMRL-WIN" as WIN
  participant "Latch window and child-lock hardware" as HW
  participant "SWC-DCMRL-DIAG" as DIAG
  BCM->>LATCH: "DDM_LockCmd and ChildLockState request with SecOC"
  LATCH->>HW: "Sample latch primary secondary and child-lock feedback"
  HW-->>LATCH: "Child lock engaged and latch fully latched"
  LATCH-->>BCM: "DoorStatus LOCKED and ChildLockState ACTIVE"
  BCM->>WIN: "WinCmd close with E2E despite window lockout"
  WIN->>HW: "Dual-inverted enable and H-bridge close"
  HW-->>WIN: "Current spike in 4 to 200 mm opening"
  WIN->>HW: "Cut-off and reversal, lockout never disables anti-pinch"
  SRS->>LATCH: "CrashUnlockReq independent E2E"
  LATCH->>HW: "Unlock latch but keep child-lock interior inhibit"
  DIAG->>HW: "UDSonLIN 0x3C diagnostic read via rear NAD"
  HW-->>DIAG: "UDS 0x3D response with child-lock and pinch status"
```

Traces: `REQ-DCMRL-FN-001`, `REQ-DCMRL-FN-002`, `REQ-DCMRL-FN-003`, `REQ-DCMRL-DI-002`.

---

## 5. Per-SWC Design (3 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|
| `SWC-DCMRL-LATCH` | `SWC-BD-DCM-LATCH` + `SWC-BD-CHILDLOCK` | QM / ASIL-B crash unlock | Rear-left latch/lock actuation, ajar veto, child-lock supervision, crash-unlock respect |
| `SWC-DCMRL-WIN` | `SWC-BD-DCM-WIN` | ASIL-B *(HARA candidate ASIL A)* | Rear-left window H-bridge, Hall normalisation, dual-channel anti-pinch, window-lockout subordination |
| `SWC-DCMRL-DIAG` | `SWC-BD-DCM-DIAG` | QM / security-critical | CAN FD ↔ LIN gateway, hierarchical UDSonLIN, NVM coding, Dem reporting |

### 5.1 `SWC-DCMRL-LATCH` — Rear Latch, Child Lock and Crash Unlock

**Responsibility.** Convert validated lock, unlock and crash-unlock commands into bounded actuator drives with dual-inverted enables, supervise child-lock mechanism feedback independently of central locking, and report `LOCKED` / `UNLOCKED` / `AJAR` / `AJAR_UNKNOWN` / `CHILDLOCK_ACTIVE` over RTE [Ref 3, Ref 12].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  CMD["CAN FD DDM_LockCmd and ChildLockCmd"] --> SEC["SecOC and E2EXf check"]
  CRASH["CAN FD CrashUnlockReq"] --> E2E["Independent E2E monitor"]
  SEC --> ARB["Latch and child-lock arbiter"]
  E2E --> ARB
  SW["Latch primary secondary child-lock and handle switches"] --> DEB["20 ms debounce and plausibility"]
  DEB --> ARB
  ARB --> CHILD["Child-lock veto on interior release"]
  ARB --> DRV["Dual-inverted enable and H-bridge drive"]
  DRV --> ACT["Rear-left lock actuator"]
  ACT --> CUR["Current sense and end-stop"]
  CUR --> ARB
  ARB --> STAT["DoorStatus and ChildLockState to RTE"]
```

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms latch runnable entry"] --> CRASHOK["Independent E2E CrashUnlockReq valid"]
  CRASHOK -->|"Yes"| CHK["Child lock engaged"]
  CHK -->|"Yes"| RESPECT["Unlock latch but keep child-lock interior inhibit"]
  CHK -->|"No"| UNLOCK["Bypass comfort auth and unlock latch"]
  CRASHOK -->|"No"| SECOK["SecOC MAC and E2EXf OK"]
  SECOK -->|"No"| SAFE["Hold last safe latch and child-lock state, Dem security event"]
  SECOK -->|"Yes"| AJAR["Latch AJAR or AJAR_UNKNOWN"]
  AJAR -->|"Yes"| VETO["VETO_AJAR, suppress lock, report status"]
  AJAR -->|"No"| CUT["Actuator current above cut-off"]
  CUT -->|"Yes"| STOP["De-energise actuator, Dem stall DTC"]
  CUT -->|"No"| DRIVE["Bounded 350 ms drive and end-stop check"]
  DRIVE --> CONF["Confirm latch and child-lock state"]
```

#### 5.1.3 Interaction sequence (child-lock contradiction and crash unlock)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "ECU-CH-SRS" as SRS
  participant "SWC-DCMRL-LATCH" as LATCH
  participant "Latch and child-lock hardware" as HW
  participant "Dem" as DEM
  BCM->>LATCH: "DDM_LockCmd with SecOC freshness"
  LATCH->>HW: "Sample primary secondary and child-lock switch"
  HW-->>LATCH: "Child-lock feedback disagrees for 500 ms"
  LATCH->>DEM: "Dem_SetEventStatus child-lock plausibility DTC"
  LATCH-->>BCM: "DoorStatus VETO_AJAR and ChildLockState UNKNOWN"
  SRS->>LATCH: "CrashUnlockReq independent E2E"
  LATCH->>HW: "Unlock latch, keep child-lock interior inhibit active"
  HW-->>LATCH: "Latch released and child lock still engaged"
  LATCH-->>BCM: "DoorStatus UNLOCKED and ChildLockState ACTIVE"
```

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "LOCKED" as LOCKED
  state "UNLOCKED" as UNLOCKED
  state "LOCK_DRIVE" as LOCK_DRIVE
  state "UNLOCK_DRIVE" as UNLOCK_DRIVE
  state "CHILD_LOCKED" as CHILD_LOCKED
  state "SAFE_FAULT" as SAFE_FAULT
  [*] --> UNLOCKED
  UNLOCKED --> LOCK_DRIVE: "Authenticated lock and no ajar veto"
  LOCK_DRIVE --> LOCKED: "Full latch confirmed"
  LOCK_DRIVE --> SAFE_FAULT: "Overcurrent or 350 ms timeout"
  LOCKED --> CHILD_LOCKED: "Child-lock engaged and feedback valid"
  CHILD_LOCKED --> LOCKED: "Child-lock disengaged and feedback valid"
  CHILD_LOCKED --> UNLOCK_DRIVE: "CrashUnlockReq keeps child-lock inhibit"
  LOCKED --> UNLOCK_DRIVE: "Authenticated unlock or CrashUnlockReq"
  UNLOCK_DRIVE --> UNLOCKED: "Latch released"
  LOCKED --> SAFE_FAULT: "Child-lock contradiction"
  SAFE_FAULT --> UNLOCKED: "Fault cleared and 0x14 or ignition cycle"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: `DDM_LockCmd`, `ChildLockCmd`, `CrashUnlockReq`, primary/secondary/child-lock/handle switches, current. Outputs: `DoorStatus`, `ChildLockState`, Dem events. Scheduling: 10 ms cyclic, 5 ms crash-unlock override *(illustrative)*. Calibration: 20 ms debounce, 350 ms actuation cap, 500 ms child-lock plausibility window *(illustrative)*. Failure modes: latch switch contradiction `B2210-01`, child-lock switch fault `B2210-03`, actuator stall `B2210-02`, E2E/SecOC reject `U0100` *(illustrative)* -> hold last safe latch/child-lock state, never bypass engaged child lock.

### 5.2 `SWC-DCMRL-WIN` — Rear Window Drive and Anti-Pinch with Lockout Subordination

**Responsibility.** Execute rear-left window motion in a 5 ms safety task with dual-channel current + Hall plausibility, hardware comparator cut-off and regulatory reversal; enforce driver window lockout on rear switches without ever disabling anti-pinch [Ref 9, Ref 10, Ref 11, Ref 12].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  WINCMD["CAN FD WinCmd and rear switch"] --> LOCKOUT["Driver window-lockout gate"]
  LOCKOUT --> E2E["E2EXf and command validity"]
  E2E --> EST["Pinch estimator and position model"]
  HALL["Hall edges and end-stop"] --> PL["Current and Hall plausibility"]
  CUR["Motor current shunt"] --> PL
  PL --> EST
  HWCOMP["Independent current comparator"] --> CUT["Hardware H-bridge cut-off"]
  EST --> HB["Dual-inverted H-bridge drive"]
  CUT --> HB
  HB --> MOT["Rear-left window motor"]
  EST --> REV["Reversal timer and travel monitor"]
  REV --> HB
  EST --> DEM["Dem pinch Hall and lockout fault events"]
```

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms safety task entry"] --> NORM["Hall normalisation and NVM CRC valid"]
  NORM -->|"No"| SAFE["Inhibit one-touch and global close, keep local anti-pinch"]
  NORM -->|"Yes"| VOLT["Supply within valid sensing window"]
  VOLT -->|"No"| PARK["Park motor off, Dem supply DTC"]
  VOLT -->|"Yes"| LOCK["Window lockout active on rear switch"]
  LOCK -->|"Yes"| REJECT["Reject rear switch, keep driver master and anti-pinch"]
  LOCK -->|"No"| BUMP["Road bump vs pinch discrimination"]
  BUMP -->|"Pinch current above threshold"| CUT["Hardware cut-off and reverse within FHTI"]
  BUMP -->|"Hall or current implausible"| SAFE
  BUMP -->|"Normal"| THERM["Motor I2t thermal budget OK"]
  THERM -->|"No"| INHIBIT["Inhibit drive until cool-down, Dem thermal DTC"]
  THERM -->|"Yes"| DRIVE["Drive H-bridge with end-stop monitor"]
  CUT --> TRAVEL["Reopen >= market reversal travel"]
```

#### 5.2.3 Interaction sequence (lockout vs anti-pinch priority)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "SWC-DCMRL-WIN" as WIN
  participant "Current Hall and comparator" as HW
  participant "Dem" as DEM
  BCM->>WIN: "WindowLockoutState ACTIVE and WinCmd close"
  WIN->>WIN: "Reject rear local switch, accept driver master global close"
  WIN->>HW: "Dual-inverted enable and H-bridge close"
  HW-->>WIN: "Hall position and motor current every 5 ms"
  HW-->>HW: "Independent comparator detects pinch current"
  HW->>WIN: "Hardware cut-off request"
  WIN->>HW: "Reverse drive for market travel >= 50 mm or >= 125 mm"
  WIN->>DEM: "Dem_SetEventStatus pinch reversal despite lockout"
  WIN-->>BCM: "WinPos and PinchEvent status"
```

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "WIN_IDLE" as WIN_IDLE
  state "MANUAL_MOVE" as MANUAL_MOVE
  state "AUTO_CLOSE" as AUTO_CLOSE
  state "LOCKOUT_INHIBIT" as LOCKOUT_INHIBIT
  state "PINCH_REVERSE" as PINCH_REVERSE
  state "THERMAL_INHIBIT" as THERMAL_INHIBIT
  state "UNNORMALISED" as UNNORMALISED
  [*] --> UNNORMALISED
  UNNORMALISED --> WIN_IDLE: "Hall end-stops learned with 0x31"
  WIN_IDLE --> LOCKOUT_INHIBIT: "Driver window lockout and rear switch input"
  LOCKOUT_INHIBIT --> WIN_IDLE: "Lockout released or driver master command"
  WIN_IDLE --> MANUAL_MOVE: "Valid manual request"
  WIN_IDLE --> AUTO_CLOSE: "One-touch or global close and no fault"
  AUTO_CLOSE --> PINCH_REVERSE: "Current Hall pinch threshold"
  MANUAL_MOVE --> PINCH_REVERSE: "Current Hall pinch threshold"
  LOCKOUT_INHIBIT --> PINCH_REVERSE: "Anti-pinch is never overridden by lockout"
  PINCH_REVERSE --> WIN_IDLE: "Market reversal travel reached"
  AUTO_CLOSE --> THERMAL_INHIBIT: "I2t or H-bridge thermal limit"
  THERMAL_INHIBIT --> WIN_IDLE: "Cool-down complete"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: `WinCmd`, rear/local switches, `WindowLockoutState`, Hall pulses, current shunt, supply voltage, NVM normalisation. Outputs: `WinPos`, `PinchEvent`, Dem events. Scheduling: 5 ms safety task, WCET <= 30 % *(illustrative)*. Calibration: pinch current threshold and temperature/bump compensation over 9–16 V / −30 °C to +80 °C [Ref 12], reversal travel by market [Ref 9, Ref 10]. Failure modes: Hall stuck/no edges, motor open/short, overcurrent, thermal shutdown, LIN timeout, supply below 9 V *(illustrative)* -> park motor off, inhibit auto-up/global close, retain local anti-pinch, DTC `B2210-11`/`U0140` *(illustrative)*.

### 5.3 `SWC-DCMRL-DIAG` — Rear LIN Gateway and UDSonLIN Diagnostics

**Responsibility.** Route CAN FD signals and UDS requests to/from `ZCU-RL` / front DCU commander and rear-left LIN NADs, supervise LIN schedule starvation, keep signed NVM coding/calibration, and gate protected writes behind `0x27` SecurityAccess or `0x29` Authentication [Ref 4, Ref 5, Ref 6].

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  CAN["CAN FD I-PDU and DoIP UDS"] --> PDUR["PduR and Dcm"]
  PDUR --> GATE["0x27 and 0x29 security gate"]
  GATE --> ROUTE["NAD and front drives rear router"]
  ROUTE --> LINIF["LinIf and LinTp 0x3C 0x3D"]
  LINIF --> LEAF["Rear-left LIN responders and front commander"]
  LEAF --> LINIF
  LINIF --> WDG["Schedule starvation supervisor"]
  WDG --> DEM["Dem and ECU-SY-SEC events"]
  NVM["NVM coding child-lock config and NAD table"] --> CRC["CRC and anti-rollback check"]
  CRC --> ROUTE
```

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms gateway runnable entry"] --> AUTH["Protected service authenticated"]
  AUTH -->|"No"| DENY["Negative response 0x33, log security event"]
  AUTH -->|"Yes"| CRC["NVM coding child-lock config and NAD CRC valid"]
  CRC -->|"No"| SAFE["Safe coding, deny writes, preserve child-lock state, Dem DTC"]
  CRC -->|"Yes"| SEG["UDSonLIN segmentation fits 0x3C 0x3D"]
  SEG -->|"No"| SPLIT["Split into consecutive frames with classic checksum"]
  SEG -->|"Yes"| STARVE["LIN schedule starvation detected"]
  STARVE -->|"Yes"| LIMP["LIMP_GW, hold last confirmed latch and window state"]
  STARVE -->|"No"| ROUTE["Route frame and update Dem node status"]
```

#### 5.3.3 Interaction sequence (hierarchical front-drives-rear diagnostic read)

```mermaid
sequenceDiagram
  participant "Tester via DoIP" as TST
  participant "ECU-SY-DCM and ZCU-RL" as ZCU
  participant "Front DCU commander" as FDCU
  participant "SWC-DCMRL-DIAG" as DIAG
  participant "Dem" as DEM
  TST->>ZCU: "DoIP routing activation and UDS 0x10 extended"
  ZCU->>FDCU: "Diagnostic gateway request to rear-left NAD"
  FDCU->>DIAG: "UDSonLIN 0x3C segmented request"
  DIAG->>DEM: "Read child-lock and pinch reversal DTC snapshot"
  DIAG-->>FDCU: "UDS 0x3D response with classic checksum"
  FDCU-->>ZCU: "Segmented diagnostic response forwarded"
  ZCU-->>TST: "Positive response or negative 0x33 on auth failure"
```

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "GW_IDLE" as GW_IDLE
  state "SIGNAL_ROUTE" as SIGNAL_ROUTE
  state "DIAG_SESSION" as DIAG_SESSION
  state "AUTH_PENDING" as AUTH_PENDING
  state "LIMP_GW" as LIMP_GW
  [*] --> GW_IDLE
  GW_IDLE --> SIGNAL_ROUTE: "KL30 wake and LIN schedule active"
  GW_IDLE --> DIAG_SESSION: "UDS 0x10 extended session"
  DIAG_SESSION --> AUTH_PENDING: "0x2E 0x2F or 0x31 protected request"
  AUTH_PENDING --> DIAG_SESSION: "0x27 or 0x29 verified"
  AUTH_PENDING --> LIMP_GW: "Authentication failed and security event logged"
  SIGNAL_ROUTE --> LIMP_GW: "LIN starvation or NAD collision"
  LIMP_GW --> SIGNAL_ROUTE: "Schedule healthy for calibrated cycles"
  DIAG_SESSION --> GW_IDLE: "S3Server timeout"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: CAN FD I-PDUs, DoIP/UDS frames, LIN frames, NVM coding, authentication proofs. Outputs: LIN signal/diagnostic frames, `DoorStatus`, `ChildLockState`, Dem/security events. Scheduling: 10 ms cyclic + event-driven diagnostic task *(illustrative)*. Calibration: NAD table, LDF slots, P2 50 ms / P2* 5000 ms / S3 5000 ms *(illustrative)*. Failure modes: schedule starvation, NAD collision, checksum error, authentication bypass attempt, NVM CRC failure -> `LIMP_GW`, deny writes, hold last confirmed latch/child-lock/window state, `B2210-07` / `U0140` *(illustrative)*.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Pinch threshold breach during close | Dual-channel current + Hall plausibility and independent hardware comparator | H-bridge cut-off and reversal within FHTI | `B2210-11` | `0x19`, `0x31` anti-pinch learn | `REQ-DCMRL-FN-001`, `REQ-DCMRL-SF-002` |
| Hall stuck, no edges or implausible speed | Edge-rate monitor vs current and power | Park motor off, inhibit auto-up and global close | `B2210-12` | `0x19`, `0x22`, `0x31` normalisation | `REQ-BODY-WIN-007`, `REQ-DCMRL-SF-003` |
| Child-lock switch contradiction | Independent child-lock feedback plausibility for 500 ms | Report `ChildLockState UNKNOWN`, preserve interior inhibit | `B2210-03` | `0x19`, `0x22` | `REQ-DCMRL-FN-002`, `REQ-DCMRL-FN-003` |
| Latch primary/secondary contradiction | 20 ms debounce and state plausibility | Report `AJAR_UNKNOWN`, veto lock | `B2210-01` | `0x19`, `0x22` | `REQ-DCMRL-FN-001` |
| Lock actuator stall or overcurrent | Bounded 350 ms timer and current cut-off | De-energise actuator, keep manual latch access | `B2210-02` | `0x19`, `0x14` | `REQ-BODY-DOOR-009` |
| Supply below valid sensing window | ADC supply monitor and LV 124 profile | Inhibit auto-up, park motor, set supply DTC | `B2210-05` | `0x19`, `0x22` | `REQ-BODY-WIN-010` |
| E2E/SecOC replay or MAC mismatch | PduR/CSM freshness and RTE E2EXf status | Reject PDU, hold last safe state, log event | `U0100` | `0x19`, `0x27` gate | `REQ-DCMRL-SE-001` |
| LIN starvation or NAD collision | Commander schedule watchdog | `LIMP_GW`, hold last confirmed door/child-lock state | `B2210-07`, `U0140` | UDSonLIN `0x3C`/`0x3D`, `0x19` | `REQ-DCMRL-DI-002` |
| NVM coding or calibration CRC invalid | Double-buffer CRC and anti-rollback counter | Safe coding, inhibit auto-up and writes | `B2210-05` | `0x31` restore calibration | `REQ-DCMRL-CF-001` |

---

## Reality Cross-Check

- **Front-drives-rear and hierarchical LIN gateways.** Production 2-DCU / 4-DCU door architectures and door-zone ICs support a front module commanding rear LIN nodes [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1, G-02 [Ref 14, Ref 15]. ISO 14229-7 requires the LIN master to handle signal-based slave faults and act as diagnostic application gateway, so `ZCU-RL` must route DoIP/UDS to the front DCU or rear commander rather than assume direct access to every rear leaf NAD (G-10).
- **Regulatory split: anti-pinch vs child protection.** UN R21 5.8.3.1 / GB 11552 4.8.3.1 require reversal before 100 N in 4–200 mm with >= 50 mm more open; FMVSS 118 S5.1/S5.2 requires reversal before 100 N or rod contact with >= 125 mm more open or 200 mm rod clearance; UN R21 5.8.4.2 requires driver-controlled rear window switches that do not override auto-reverse; UN R11 6.3.2 / 49 CFR 571.206 S4.3.1 govern rear door child locks [Ref 9, Ref 10, Ref 12]. Published HARA rates unintended power-window closing ASIL A [Ref 11], so the catalogue ASIL-B is *(illustrative)* pending OEM HARA (G-03).
- **µA quiescent budget vs 01c mA allocation.** Target < 100 uA per 12 V ECU [Ref 13] and LV 124 E-19 <= 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 16] conflict with the 01c < 1–2 mA per-module assumption unless an OEM exemption is documented; measure after 2 h soak with active wake polling (G-01).
- **AUTOSAR mechanism precision.** E2EXf is invoked by the RTE and requires the receiving SWC to evaluate the check return code [Ref 2]; SecOC integrates at PduR with CSM and an external Freshness Manager [Ref 3]; `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 4]; `0x3C`/`0x3D` diagnostic frames always use classic checksum [Ref 5].
- **ISO 21448:2022 SOTIF for bump-vs-pinch inference.** Unintended closing or missed reversal caused by road-bump misclassification, temperature/ageing drift or pinch-strip blind spots is an intended-functionality hazard without an E/E fault; complement ISO 26262 with ISO 21448:2022 trigger-condition and scenario-based verification ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26), while UN R21 / FMVSS 118 / GB 11552 / QC/T 1210-2024 force and reversal limits remain performance acceptance criteria, not ASIL assignments.
- **Open calibration ledger.** Confirm OEM HARA ASIL A vs B and FHTI from 100 N / 4–200 mm bench traces; child-lock feedback plausibility window and mechanical fail-safe behaviour; current/Hall thresholds and bump-vs-pinch discrimination over −30 °C to +80 °C; market reversal travel; eFuse trip curves and E-22 output class; E-19 exemption vs µA budget; front-drives-rear NAD/schedule ownership and gateway routing; `0x27`/`0x29` key provisioning and SecOC freshness sync; production DID/RID/DTC numbers; 24 V code E qualification.

---

## References

1. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
2. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) (accessed 2026-12-26).
3. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication, Classic Platform R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
4. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) and [AUTOSAR_CP_SWS_DiagnosticCommunicationManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticCommunicationManager.pdf) (accessed 2026-12-26).
5. ISO. [ISO 14229-7:2022 — UDSonLIN sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [UDSonLIN transport and NAD reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
6. ISO. [ISO 14229-7:2022 — Road vehicles, unified diagnostic services, Part 7: UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-26).
7. LIN-CiA. [LIN 2.2A Specification Package mirror](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) and [LIN standards and specifications](https://lin-cia.org/standards); ISO. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
8. ISO. [ISO 16750-2:2023 — Electrical loads](https://www.iso.org/standard/76119.html) and [public preview of clauses 4.2–4.7](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) (accessed 2026-12-26).
9. UNECE. [UN Regulation No. 21, paragraphs 5.8.3 and 5.8.4 rear window switches](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A42008X0716%2801%29) and [GB 11552-2009 interior fittings and anti-pinch](https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf) (accessed 2026-12-26).
10. eCFR. [49 CFR 571.118 — FMVSS No. 118 automatic reversal](https://www.law.cornell.edu/cfr/text/49/571.118) and [49 CFR 571.206 — FMVSS No. 206 door locks and door retention](https://www.law.cornell.edu/cfr/text/49/571.206) (accessed 2026-12-26).
11. IJSART. [Power window ISO 26262 safety case study (ASIL A unintended closing)](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf); Microchip. [AVR480 anti-pinch system for electrical window application note](https://ww1.microchip.com/downloads/en/Appnotes/doc7559.pdf) (accessed 2026-12-26).
12. UNECE / QC/T. [UN Regulation No. 11, paragraph 6.3.2 rear door locking devices](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A42011X1216%2802%29) and [QC/T 1210-2024 anti-pinch system for automobile](https://www.chinesestandard.net/PDF.aspx/QCT1210-2024) (accessed 2026-12-26).
13. TI. [Low quiescent-current automotive design note SSZT115 (<100 uA per 12 V ECU target)](https://www.ti.com/lit/ta/sszt115/sszt115.pdf) and [SNVA780](https://www.ti.com/lit/an/snva780/snva780.pdf) (accessed 2026-12-26).
14. Aumovio. [Door control units product architecture (2-DCU / 4-DCU, front drives rear)](http://www.aumovio.com/en/solutions/vehicle-e-e-architectures/body-and-actuator-control/control-units-for-passenger-cars/door-control-units.html); TI. [Automotive Door Electronics Architectures SBA A761A](https://www.ti.com/lit/ab/sbaa761a/sbaa761a.pdf) (accessed 2026-12-26).
15. STMicroelectronics. [Automotive solutions for body and convenience (door-zone ICs, front drives rear)](https://www.st.com/resource/en/brochure/st12623_brautobc0818_ep_web.pdf) (accessed 2026-12-26).
16. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V), E-17 / E-19 / E-22](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
17. UNECE / ISO. [UN R155 [2025/5] and UN R156 01 series](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html); [ISO 26262-9:2018](https://www.iso.org/standard/68391.html) (accessed 2026-12-26).

