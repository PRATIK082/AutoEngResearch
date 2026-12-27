# ECU-BD-DCM-RR ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-rr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-rr.md).

# ECU-BD-DCM-RR — Door Control Module — Rear Right: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-DCM-RR` · **Canonical name:** Door Control Module — Rear Right · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `WEB-B`, hosted in `ZCU-RR`, `S32K3` SoC class, LIN + CAN FD, ASIL-B *(illustrative pending OEM HARA)*, placement `ZCU` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [sibling DCM-RL dossier](./ecu-bd-dcm-rl.md).

**Evidence convention.** Every numeric value is tied to a cited URL in [References](#references) (all accessed 2026-12-26) or explicitly marked *(illustrative)* / *(assumption)*. ASIL-B is the catalogue allocation, not a certified rating; published power-window HARA literature finds ASIL A for "avoid unintended closing" [Ref 11], so OEM HARA must confirm the final ASIL. DTC hex codes, NADs, LDF slots, task periods and current thresholds are *(illustrative)* unless quoted from a standard.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-DCM-RR` is the **rear-right door control function**: a logical ECU deployed as a rear-door smart edge node / `ZCU-RR` I/O island with local H-bridges, latch and child-lock switches, Hall/current sensing and eFuse supervision [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1, G-02. It owns rear-right latch/lock actuation, rear window anti-pinch under driver window lockout, rear child lock, and rear-right LIN diagnostics in a front-drives-rear topology [Ref 14, Ref 15]. Because `ZCU-RR` also hosts `ECU-BD-PTG` and `ECU-BD-KICK`, the rear-right door function shares the zone power budget and load-shed order with the power tailgate while keeping its own independent anti-pinch cut-off path.

1. **Boot and normalisation.** HSM-verified A/B image boots AUTOSAR CP R24-11. `SWC-DCMRR-WIN` restores Hall end-stop normalisation from CRC-checked double-buffered NVM; corrupt or absent data forces `WIN_UNNORMALISED`, inhibits one-touch/global close and keeps anti-pinch active for manual motion *(assumption)*.
2. **Authority and message validation.** CAN FD command I-PDUs from `ECU-BD-BCM` / `ECU-BD-DCM-FR` are checked by SecOC (MAC + freshness) at PduR and E2EXf (CRC/counter/Data-ID) at RTE [Ref 2, Ref 3]; `CrashUnlockReq` from `ECU-CH-SRS` has independent E2E and top priority, while an absent heartbeat never asserts unlock [D4 derivation](../domains/04-body-comfort-lighting.md) §5.9.
3. **Latch, ajar and child lock.** `SWC-DCMRR-LATCH` samples primary/secondary latch and child-lock feedback with 20 ms debounce *(illustrative)*, drives bounded lock/unlock actuation, reports `AJAR` / `AJAR_UNKNOWN` / `LOCKED` / `CHILDLOCK_ACTIVE`, and **never bypasses an engaged child lock** on crash unlock (`REQ-BODY-DOOR-023`, `REQ-BODY-DOOR-028`).
4. **Local anti-pinch loop.** Rear-right window close executes in a 5 ms safety task inside the door I/O island: current + Hall plausibility and independent hardware comparator trigger H-bridge cut-off and reversal within FHTI <= 200 ms *(illustrative)*, independent of `HPC-CENTRAL`, Ethernet and tailgate motor control [Ref 9, Ref 10, Ref 11, Ref 12].
5. **eFuse and zone power arbitration.** Each rear-right motor and lock group is eFuse-protected with current/temperature feedback; on overcurrent or thermal stress the affected group trips while crash unlock and manual mechanical release remain available. Under cold-crank shed the window comfort loads yield before latch state and exterior lighting [D4 derivation](../domains/04-body-comfort-lighting.md) §5.8.
6. **Hierarchical diagnostics.** `SWC-DCMRR-DIAG` acts as UDSonLIN responder on `0x3C`/`0x3D` with unique rear-right NAD; where the front-right DCU commands rear NADs, `ZCU-RR` routes DoIP/UDS through that DCU as diagnostic gateway and detects schedule starvation [Ref 5, Ref 6, D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-10].
7. **Sleep, wake and µA budget.** LIN dominant wake pulse (250 us–5 ms, normative [Ref 7]) and local switch matrix qualify in the SBC; parked supply target < 100 uA at 12 V *(sourced target)* [Ref 13], reconciled against LV 124 E-19 [Ref 16] and the `ZCU-RR` + tailgate aggregate budget.

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-DCM-RR` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional / local safety island.** Anti-pinch reversal and hardware H-bridge cut-off stay local in the rear-right door node with FHTI <= 200 ms *(illustrative)* [D4 derivation](../domains/04-body-comfort-lighting.md) §1, G-03. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Rear-right H-bridges, eFuse groups, latch/child-lock switches and LIN channel sit near the harness in `ZCU-RR` / rear-right door edge node [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; 2-DCU / 4-DCU and front-drives-rear topologies are production-real [Ref 14, Ref 15]. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Global close choreography and OTA campaign control stay on `HPC-CENTRAL`; rear-right door executes authenticated commands and holds last safe state on timeout. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** `ZCU-RR` reset cannot hot-swap rear-right door power stages to `ZCU-RL` without duplicated H-bridges; latch/child-lock state is mirrored as logic [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy rear door ECU binaries may persist on CAN FD during phased migration; no new DCM-RR function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-RR` I/O island with persistent rear-right door electronics; co-located with `ECU-BD-PTG` / `ECU-BD-KICK` zone loads but with separate eFuse groups and anti-pinch loop [catalogue baseline; Ref 14, Ref 15]. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep safety core and SBC watchdog *(assumption)*; rear door-zone ICs support LIN/CAN and H-bridges with front-drives-rear [Ref 15]. |
| **Software stack** | AUTOSAR CP R24-11: Application SWCs → RTE → `Com`, `PduR`, `CanIf`, `LinIf`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm`, `Dem`, `NvM`, `WdgM`, `FiM` → MCAL `Mcu`, `Fls`, `Can`, `Lin`, `Adc`, `Dio`, `Pwm`, `Gpt` [Ref 1, Ref 2, Ref 3, Ref 4]. |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian unless contract states otherwise) with SecOC + E2EXf; LIN 2.2A / ISO 17987 1–20 kbit/s (19.2 kbit/s typical), 1–8 bytes, enhanced checksum for signal frames and classic checksum for `0x3C`/`0x3D` [Ref 5, Ref 6, Ref 7]; physical NAD 0x01–0x7D, go-to-sleep 0x00, functional 0x7E single-frame only [Ref 5]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, load dump test A or B per vehicle architecture [Ref 8]; anti-pinch validity window 9–16 V and −30 °C to +80 °C per QC/T 1210-2024 [Ref 12]. |
| **Quiescent / output current** | Target < 100 uA per 12 V ECU parked *(sourced target)* [Ref 13]; LV 124 E-19 <= 0.1 mA averaged over 12 h at `T <= 40 °C` (<= 0.2 mA above +40 °C) for wake-capable KL30 supply [Ref 16]; E-22 outputs withstand >= 3× nominal for 30 min at `Tmax` [Ref 16]. Aggregate `ZCU-RR` + tailgate + door sleep must stay within the µA budget [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. |
| **Thermal / EMC** | H-bridge junction derate at 110 °C and cut-off at 125 °C *(illustrative)* plus motor I2t model; ISO 16750-2 excludes EMC [Ref 8], so emissions/immunity are qualified under CISPR 25, ISO 11452 and UN R10 [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for pinch protection and crash unlock; ASIL A candidate from published power-window HARA [Ref 11]; ISO/SAE 21434 TARA-driven SecOC freshness, diagnostic authentication and HSM key storage *(assumption)* [Ref 3, Ref 17]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-DCM-RR` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Manual rear window or no rear power window; child lock retained; no power tailgate | `SWC-DCMRR-WIN` gated off; `SWC-DCMRR-LATCH` and child lock active; `SWC-DCMRR-DIAG` reduced NAD table |
| `VAR-PSUV-001` (premium SUV) | Power rear window with one-touch and anti-pinch, electric child lock, power tailgate co-hosted in `ZCU-RR` | Full `SWC-DCMRR-WIN` learning; zone shed order separates door window from `ECU-BD-PTG` eFuse groups |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, reinforced latch duty, window lockout mandatory, cargo-zone loads | 24 V eFuse trip curve, ISO 16750-2 code E qualification, retained child-lock and anti-pinch |

### 1.5 Diagram — logical and physical rear-right door topology

```mermaid
flowchart LR
  HPC["HPC-CENTRAL comfort policy"] -->|"1000BASE-T1 SOME-IP"| ZRR["ZCU-RR and DCM-RR I/O island"]
  BCM["ECU-BD-BCM and ECU-BD-DCM-FR commander"] -->|"CAN FD or LIN front drives rear"| ZRR
  SRS["ECU-CH-SRS crash signal"] -->|"CAN FD independent E2E"| ZRR
  ZRR --> LATCH["Rear-right latch lock and child-lock switches"]
  ZRR --> WIN["Rear-right window H-bridge Hall and current"]
  ZRR --> EFUSE["Door eFuse groups separate from tailgate"]
  EFUSE --> PTG["ECU-BD-PTG and ECU-BD-KICK zone loads"]
  ZRR -->|"LIN responder or leaf commander"| LEAF["Rear-right smart window and leaf NADs"]
  LEAF -->|"0x3C and 0x3D UDSonLIN"| ZRR
  ZRR -->|"DoorStatus ChildLockState WinPos"| BCM
```

### 1.6 Diagram — power path, eFuse isolation and redundancy boundary

```mermaid
flowchart TB
  KL30["KL30 battery feed"] --> EFUSE["Rear-right eFuse groups door and tailgate"]
  EFUSE --> SBC["SBC watchdog and LIN wake qualification"]
  SBC --> MCU["S32K3 MCU 5 ms safety task"]
  MCU -->|"Dual-inverted enable"| HB["Window and lock H-bridges"]
  KL30 --> HB
  SHUNT["Current shunt Hall edges and end-stop"] -->|"Independent hardware comparator"| CUT["Hardware H-bridge cut-off"]
  SHUNT -->|"ADC and GPT acquisition"| MCU
  MCU -->|"Reversal command within FHTI"| HB
  CUT --> HB
  CHILD["Mechanical child-lock feedback"] -->|"Independent interior release inhibit"| MCU
  ZRL["ZCU-RL peer logic mirror"] -.->|"Logic state only no I/O swap"| MCU
  SRS -->|"CrashUnlockReq with child-lock respect"| MCU
```

Traces: `REQ-BD-SF-002`, `REQ-BD-EN-005`, `REQ-BODY-DOOR-023`, `REQ-BODY-WIN-005`.

---

## 2. Use-Case Catalogue (6 `UC-DCMRR-*`)

All ASIL tags, debounce values and budgets are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-DCMRR-01` | Rear-right lock/unlock with ajar veto | `DDM_LockCmd` with valid SecOC + E2E; KL30 present | `SWC-DCMRR-LATCH` | QM policy, ASIL A local veto | Bounded 350 ms lock drive, `LOCKED` / `VETO_AJAR` reported within 300 ms | `UC-BD-01`, `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-014` |
| `UC-DCMRR-02` | Rear-right one-touch close with anti-pinch | Rear switch or authenticated global close, driver window lockout inactive, normalised | `SWC-DCMRR-WIN` | ASIL-B *(illustrative; HARA candidate ASIL A)* | Stop and reverse before 100 N in 4–200 mm; reopen >= 50 mm UN R21 or >= 125 mm FMVSS 118 | `UC-BD-02`, `REQ-BODY-WIN-002` |
| `UC-DCMRR-03` | Rear child lock, window lockout and tailgate coexistence | Child-lock switch, driver window lockout or zone shed command | `SWC-DCMRR-LATCH`, `SWC-DCMRR-WIN` | QM / ASIL-B child containment *(illustrative)* | Interior handle inoperative, rear switches inhibited without disabling anti-pinch; door eFuse shed independent of `ECU-BD-PTG` | `REQ-BODY-DOOR-003`, `REQ-BODY-WIN-005`, `REQ-BD-EN-004` |
| `UC-DCMRR-04` | Crash unlock respecting engaged child lock | E2E-valid `CrashUnlockReq` from `ECU-CH-SRS` | `SWC-DCMRR-LATCH`, `SWC-DCMRR-WIN` | ASIL-B escape path *(illustrative)* | Unlock non-child-locked latch, inhibit window close; never bypass engaged child lock | `UC-BD-10`, `REQ-BODY-DOOR-028`, `REQ-BODY-DOOR-023` |
| `UC-DCMRR-05` | Front-drives-rear LIN and UDSonLIN service | Authorised tester via DoIP/CAN FD and rear-right NAD | `SWC-DCMRR-DIAG` | QM / security-critical | `0x3C`/`0x3D` segmented transport, `0x27`/`0x29` gate for `0x2E`/`0x31`, eFuse trip and starvation diagnosis | `UC-BD-12`, `REQ-BD-DI-002`, `REQ-BODY-WIN-008` |
| `UC-DCMRR-06` | Parked µA sleep, LIN wake and cold-crank recovery | Terminal 15 OFF, LIN wake pulse 250 us–5 ms or crank dip | `SWC-DCMRR-DIAG`, `SWC-DCMRR-WIN` | QM / ASIL-B state retention | < 100 uA parked *(sourced target)*, shed window comfort first, inhibit auto-up below 9 V and resync after recovery | `UC-BD-11`, `REQ-BODY-WIN-010`, `REQ-BODY-DOOR-026` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-DCMRR-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*` and `SCN-BODY-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMRR-FN-001` | SWE.1 | `**Implements**:` `REQ-BODY-WIN-002`, `REQ-BODY-WIN-005` — while closing the rear-right window under manual, one-touch or global close, the module shall stop and reverse before squeezing force reaches 100 N in the 4–200 mm zone, reopening to initial position, >= 50 mm (UN R21) or >= 125 mm / 200 mm rod clearance (FMVSS 118); driver window lockout shall inhibit rear switches but shall **not** override auto-reverse [Ref 9, Ref 10, Ref 11, Ref 12]. | Normative pinch protection plus regulatory child safety. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-WIN-001`, `REQ-BODY-WIN-005`, `UC-BD-02`, `UC-BD-03` | Bench force-rod test, HIL lockout vs pinch matrix, vehicle witness | `UC-DCMRR-02`, `UC-DCMRR-03` |
| `REQ-DCMRR-FN-002` | SWE.1 | Rear child lock shall keep the interior door-handle release inoperative for the rear-right door while engaged, shall operate independently of central locking, shall keep the exterior handle effective whenever unlocked, and shall report confirmed child-lock state [Ref 12]. | UN R11 6.3.2 / 49 CFR 571.206 S4.3.1 child-protection requirement. | QM / P0 | `REQ-BODY-DOOR-003`, `REQ-BODY-DOOR-023` | Bench mechanical/electrical check and HIL state feedback test | `UC-DCMRR-03` |
| `REQ-DCMRR-FN-003` | SYS.1 | On E2E-valid `CrashUnlockReq`, the module shall bypass comfort authentication, unlock the rear-right latch and inhibit closing motion, but shall **never** bypass an engaged child lock, holding the request until confirmed or calibrated timeout [Ref 3, Ref 12]. | Post-crash escape without defeating child containment. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-DOOR-028`, `REQ-BODY-DOOR-023`, `REQ-BD-FN-004` | Crash-signal HIL with child lock both engaged and disengaged | `UC-DCMRR-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMRR-PT-001` | SYS.2 | Detection-to-reversal-command shall complete within 100 ms *(assumption)* and the full local anti-pinch reaction interval (FHTI) within <= 200 ms *(illustrative)* inside the rear-right door I/O island, with no dependence on `HPC-CENTRAL`, Ethernet or `ECU-BD-PTG` availability. | Keep pinch reaction bounded and local to the actuator. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-WIN-002`, `REQ-BD-PT-001`, `HAZ-BD-001` | HIL worst-case latency with Ethernet severed and tailgate active; bench force trace | `UC-DCMRR-02` |
| `REQ-DCMRR-PT-002` | SWE.2 | `SWC-DCMRR-WIN` shall run in a 5 ms cyclic safety task, `SWC-DCMRR-LATCH` in a 10 ms task and `SWC-DCMRR-DIAG` in a 10 ms task with WCET <= 30 % of each period *(illustrative)*; LIN 2.2A 19.2 kbit/s typical within 1–20 kbit/s, 20–100 ms slots and 150 ms frame timeout *(illustrative)* [Ref 5, Ref 7]. | Deterministic isolation of safety-relevant runnables co-hosted with tailgate loads. | ASIL-B *(illustrative)* / P1 | `REQ-BD-PT-002`, `REQ-BD-PT-003`, `REQ-BODY-WIN-009` | WCET measurement, LDF static audit and bus schedule trace | `UC-DCMRR-01`, `UC-DCMRR-05` |
| `REQ-DCMRR-PT-003` | NFR | Door-RR-attributable parked current shall meet < 100 uA at 12 V *(sourced target)* [Ref 13] and LV 124 E-19 <= 0.1 mA averaged over 12 h at `T <= 40 °C` (<= 0.2 mA above +40 °C) for wake-capable KL30 supply [Ref 16]; `ZCU-RR` aggregate includes tailgate and kick sensor budgets. | Prevent battery discharge during parking. | QM / P2 | `REQ-BODY-DOOR-026`, `REQ-BD-PT-004` | E-19 closed-circuit bench measurement after 2 h and 12 h soak | `UC-DCMRR-06` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMRR-SF-001` | SYS.1 | Safety Goal: prevent pinch/trap injury during rear-right powered closing and preserve emergency unlock under single-point faults; ASIL determined by OEM HARA, catalogue allocation ASIL-B *(illustrative)*, published HARA literature indicates ASIL A for unintended closing [Ref 11]. | ISO 26262 concept-phase safety goal from severity, exposure and controllability. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-001`, `HAZ-BD-001`, `REQ-BODY-WIN-002` | HARA review, FTA and FMEDA sign-off | `UC-DCMRR-02`, `UC-DCMRR-04` |
| `REQ-DCMRR-SF-002` | SYS.2 | TSR: dual-channel plausibility of motor current and Hall feedback shall trigger independent hardware H-bridge cut-off and reversal within FHTI <= 200 ms *(illustrative)*; dual-inverted enables and SBC watchdog supervise the output path; safe state = motor off, latch mechanically operable, child-lock state unchanged [D4 derivation](../domains/04-body-comfort-lighting.md) §5.2. | Single-sensor stuck-at or software fault must not defeat anti-pinch. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-002`, `REQ-BODY-WIN-007`, `REQ-BODY-DOOR-009` | Fault injection on current shunt, Hall, eFuse and watchdog | `UC-DCMRR-02`, `UC-DCMRR-03`, `UC-DCMRR-06` |
| `REQ-DCMRR-SF-003` | SWE.1 | SSR: on E2E/SecOC rejection, eFuse trip, supply below 9 V *(illustrative)*, Hall fault or LIN timeout (150 ms *(illustrative)* / 300 ms per `REQ-BODY-WIN-009`), the module shall de-energise affected motion outputs, inhibit one-touch and global close, keep anti-pinch valid for permitted motion, hold last safe latch/child-lock state and report Dem immediately. | Fail-safe rather than fail-dangerous on sensor, supply, eFuse and communication loss; ISO 26262-9 FFI with QM comfort runnables. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-WIN-007`, `REQ-BODY-WIN-010`, `REQ-BODY-DOOR-009`, `REQ-BD-SF-003` | Unit fault injection and integration HIL | `UC-DCMRR-02`, `UC-DCMRR-03`, `UC-DCMRR-06` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMRR-SE-001` | SYS.2 | `DDM_LockCmd`, `ChildLockCmd` and `WinCmd` I-PDUs shall carry SecOC MAC + freshness value at PduR and E2EXf CRC/counter/Data-ID at RTE; replay, MAC mismatch or freshness rollback shall be rejected and logged without changing door or child-lock state [Ref 2, Ref 3]. | Child-lock spoofing and illegal remote close are attack surfaces. | Security P1 *(assumption)* | `REQ-BODY-DOOR-010`, `REQ-BD-SE-002` | SecOC negative test with replayed and stale PDUs | `UC-DCMRR-01`, `UC-DCMRR-03` |
| `REQ-DCMRR-SE-002` | SWE.1 | Protected UDS writes to pinch thresholds, eFuse trip curves, NAD tables, child-lock configuration and actuator-control `0x2F` shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM storage with anti-rollback counter [Ref 4, Ref 17]. | Block unauthorised calibration and physical actuation via diagnostics. | Security P1 *(assumption)* | `REQ-BODY-DOOR-010`, `REQ-BD-SE-003`, `REQ-BODY-WIN-008` | UDS authentication bypass test and signed-rollback test | `UC-DCMRR-05` |
| `REQ-DCMRR-SE-003` | SWE.2 | The module shall reject duplicate LIN NAD responses, unauthenticated UDSonLIN writes and unauthenticated SOME/IP service offers; security events shall be forwarded to `ECU-SY-SEC` without exporting key material. | Bound diagnostic and service attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004`, `REQ-BODY-DOOR-021` | Fuzz test on UDSonLIN, CAN FD and diagnostic gateway | `UC-DCMRR-05` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMRR-DI-001` | SYS.2 | The rear-right door function shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` layers 5–7 and `Dem` event storage; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 4, Ref 6]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BODY-WIN-008`, `REQ-BODY-DOOR-025`, `REQ-BD-DI-001` | UDS conformance suite and timing measurement | `UC-DCMRR-05` |
| `REQ-DCMRR-DI-002` | SWE.2 | UDSonLIN segmented transport shall use `0x3C` Master Request and `0x3D` Slave Response with classic checksum, physical NAD 0x01–0x7D, go-to-sleep NAD 0x00 and functional NAD 0x7E single frame only; where a front DCU commands rear NADs, `ZCU-RR` shall route DoIP/UDS to that DCU as diagnostic gateway and each commander shall detect schedule starvation [Ref 5, Ref 6, D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-10]. | Reach rear leaf nodes behind hierarchical LIN gateways. | QM / P1 | `REQ-BD-DI-002`, `REQ-BODY-WIN-009` | Multi-frame ZCU-to-front-DCU-to-RR gateway and starvation test | `UC-DCMRR-05` |
| `REQ-DCMRR-DI-003` | SWE.3 | DTCs shall store snapshot of battery voltage, ambient/junction temperature, motor current, Hall position, eFuse state, latch and child-lock state and LIN node state for pinch reversal count, eFuse trip, stall, open/short load, child-lock contradiction, `U0140` lost communication and SecOC anomaly *(DTC hex codes illustrative)*; `0x31` shall cover window normalisation and anti-pinch learning with checksummed NVM result [Ref 4, Ref 6]. | Traceable diagnosis including eFuse trips shared with tailgate zone. | QM / ASIL-B *(illustrative)* / P2 | `REQ-BODY-WIN-008`, `REQ-BODY-DOOR-008`, `REQ-BD-DI-003`, `REQ-BD-DI-004` | Fault injection plus `0x19` snapshot readback and `0x31` EOL run | `UC-DCMRR-02`, `UC-DCMRR-03`, `UC-DCMRR-05` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMRR-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and gate absent power-window outputs at a configuration gate rather than by unconditional branching; invalid CRC defaults to safe coding with child-lock state preserved. | One binary across variants with deterministic safe fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix and NVM CRC corruption test | `UC-DCMRR-03` |
| `REQ-DCMRR-CF-002` | SWE.2 | LDF, NAD tables, commander/responder roles and eFuse group allocation shall be generated from the canonical D4 topology with unique NAD per responder and separate door vs tailgate eFuse groups [Ref 5, Ref 7]. | Avoid frame collision, diagnostic mis-addressing and shared-fuse cascade. | QM / P1 | `REQ-BD-CF-002`, `REQ-BODY-WIN-009` | LDF static audit, fuse-map audit and bus trace | `UC-DCMRR-05` |
| `REQ-DCMRR-CF-003` | SWE.3 | Market coding shall select UN R21 / GB 11552 >= 50 mm or FMVSS 118 S5.2 >= 125 mm / 200 mm rod clearance reversal travel by data [Ref 9, Ref 10, Ref 12]; 24 V `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 8]. Tailgate anti-pinch limits belong to `ECU-BD-PTG` and shall not be applied to the rear door window. | Regulatory compliance by configuration without forking safety mechanisms. | ASIL-B *(illustrative)* / P1 | `REQ-BODY-WIN-002`, `REQ-BD-CF-003` | Market-coding regression and 24 V bench test | `UC-DCMRR-02` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMRR-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 little-endian payloads unless a service contract states otherwise, with `E2EXf` via RTE and SecOC MAC + freshness on lock, child-lock and window commands [Ref 2, Ref 3]. | Interoperable, tamper-evident zone communication. | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-DCMRR-01`, `UC-DCMRR-04` |
| `REQ-DCMRR-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with protected identifier, enhanced checksum for 2.x responders and payload counter on motion/lock frames *(illustrative)*; diagnostic frames `0x3C`/`0x3D` always use classic checksum [Ref 5, Ref 7]. | Detect corrupted or stale LIN data. | ASIL-B *(illustrative)* / P1 | `REQ-BODY-WIN-009`, `REQ-BD-IF-003` | LIN conformance and checksum/counter fault injection | `UC-DCMRR-01`, `UC-DCMRR-05` |
| `REQ-DCMRR-IF-003` | SWE.1 | `DoorStatus`, `ChildLockState`, `WindowLockoutState`, `WinPos`, `PinchEvent` and `DoorEFuseStatus` shall publish on CAN FD with E2E Profile 1/2 and event/20–100 ms cycles; `CrashUnlockReq` carries independent E2E and top priority; timeout 300 ms *(illustrative)* holds last safe state [Ref 3]. | Preserve safe state on service loss and crash dominance. | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-004`, `REQ-BODY-DOOR-007`, `REQ-BODY-DOOR-023` | Network fault injection and E2E status check | `UC-DCMRR-03`, `UC-DCMRR-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMRR-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start and load dump test A or B per vehicle architecture; 24 V variant uses code E 10–32 V [Ref 8]; anti-pinch validity shall be guaranteed over QC/T 1210-2024 9–16 V and −30 °C to +80 °C [Ref 12]. | Electrical stress survival without unsafe window motion. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-WIN-010`, `REQ-BD-EN-001` | ISO 16750-2 and QC/T 1210-2024 lab qualification | `UC-DCMRR-02`, `UC-DCMRR-06` |
| `REQ-DCMRR-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 Part I E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 16]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 8]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC chamber reports | `UC-DCMRR-06` |
| `REQ-DCMRR-EN-003` | HWE | Door eFuse groups and H-bridges shall derate on junction-temperature rise and cut back before thermal shutdown *(110 °C derate / 125 °C cut-off illustrative)*, implement motor I2t protection, isolate tailgate eFuse groups, and survive LV 124 E-22 3× nominal for 30 min at `Tmax` [Ref 16]. | Prevent thermal damage, shared-fuse cascade and loss of pinch protection. | ASIL-B *(illustrative)* / P1 | `REQ-BODY-WIN-006`, `REQ-BD-EN-003` | Thermal chamber load test and eFuse trip measurement | `UC-DCMRR-02`, `UC-DCMRR-03` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement and gate relation | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-DCMRR-001` | `**Implements**:` `DOM-BD-001` — D4 domain intent for rear-right access, child protection, anti-pinch, eFuse isolation, µA parked sleep and diagnostics | `ATP-DCMRR-001` (Acceptance Test Plan) | Vehicle-level UN R11, UN R21, FMVSS 206/118, GB 11552 acceptance | `REQ-DCMRR-FN-001`..`003` | **Status**: Approved |
| `SYS.1` | `SYS1-DCMRR-001` | `**Implements**:` `SYS1-BD-001` — vehicle safety goal: pinch <= 100 N in 4–200 mm [Ref 9, Ref 10], child containment and crash unlock | `ATP-DCMRR-002` (Vehicle Acceptance) | HARA validation, force-rod bench witness, child-lock and escape test | `REQ-DCMRR-FN-001`, `REQ-DCMRR-FN-003`, `REQ-DCMRR-SF-001` | **Status**: Approved |
| `HAZ` | `HAZ-DCMRR-001` | `**Implements**:` `HAZ-BD-001` — HARA / FTA / FMEA for unintended close, pinch sensor stuck-at, eFuse trip cascade and child-lock contradiction | `ATP-DCMRR-002`, `STP-DCMRR-001` | ISO 26262 hazard review, FMEDA, ASIL A vs B confirmation [Ref 11] | `REQ-DCMRR-SF-001`..`003` | **Status**: Approved |
| `SYS.2` | `SYS2-DCMRR-001` | `**Implements**:` `HAZ-DCMRR-001`, `SYS2-BD-001` — allocation to `ZCU-RR`, CAN FD + LIN, FHTI <= 200 ms *(illustrative)*, SecOC/E2EXf, G2 + G1, eFuse separation from tailgate | `STP-DCMRR-001` (System Test Plan) | HIL network fault injection, FHTI with tailgate active, front-drives-rear gateway, crank dips | `REQ-DCMRR-PT-001`, `REQ-DCMRR-SF-002`, `REQ-DCMRR-IF-001` | **Status**: Approved |
| `HWE` | `HWE-DCMRR-001` | `**Implements**:` `SYS2-DCMRR-001` — dual H-bridges, eFuse groups, shunt/Hall conditioning, independent comparator cut-off, child-lock switch interface, SBC watchdog, LV 124 / ISO 16750-2 limits | `STP-DCMRR-002` (Hardware Integration Test) | Bench short circuit, eFuse trip, E-19/E-22, thermal derate, child-lock mechanical check | `REQ-DCMRR-EN-001`..`003`, `REQ-DCMRR-PT-003` | **Status**: Approved |
| `SWE.1` | `SWE1-DCMRR-001` | `**Implements**:` `SWE1-BD-001` — software safety/security requirements, dual-inverted enables, E2E return-code evaluation, crash/child-lock priority, FFI | `ITP-DCMRR-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism and diagnostic verification | `REQ-DCMRR-SF-003`, `REQ-DCMRR-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-DCMRR-001` | `**Implements**:` `SWE1-DCMRR-001` — AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 5/10 ms scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..4] | `ITP-DCMRR-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-DCMRR-PT-002`, `REQ-DCMRR-DI-002`, `REQ-DCMRR-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-DCMRR-001` | `**Implements**:` `SWE2-DCMRR-001` — module design: per-SWC state machines, 20 ms debounce, child-lock plausibility, pinch estimator, eFuse fault classification | `UTP-DCMRR-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-DCMRR-DI-003`, `REQ-DCMRR-CF-003`, `REQ-DCMRR-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-DCMRR-001` | `**Implements**:` `SWE3-DCMRR-001` — static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted enable word, Dem call and child-lock veto check (Section 5.5) | `UTP-DCMRR-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-DCMRR-SF-002`, `REQ-DCMRR-SE-002`, `REQ-DCMRR-FN-003` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-DCMRR-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-DCMRR-001`/`002`, `HAZ-DCMRR-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-DCMRR-001`, `STP-DCMRR-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-DCMRR-001` | HARA / FTA / FMEA for pinch, latch, child lock and eFuse | Feeds `SYS1-DCMRR-001` Safety Goal and `SYS2-DCMRR-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-DCMRR-001`, `ITP-DCMRR-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-DCMRR-001`, `UTP-DCMRR-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-DCMRR-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `HAZ` <-> `SYS.2` <-> `HWE` <-> `SWE.1`..`SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.3 Diagram — child lock, eFuse trip and crash-unlock interaction

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "ECU-CH-SRS" as SRS
  participant "SWC-DCMRR-LATCH" as LATCH
  participant "SWC-DCMRR-WIN" as WIN
  participant "Rear-right eFuse and sensors" as HW
  participant "SWC-DCMRR-DIAG" as DIAG
  BCM->>LATCH: "DDM_LockCmd and ChildLockState request with SecOC"
  LATCH->>HW: "Sample latch primary secondary and child-lock feedback"
  HW-->>LATCH: "Child lock engaged and latch fully latched"
  LATCH-->>BCM: "DoorStatus LOCKED and ChildLockState ACTIVE"
  BCM->>WIN: "WinCmd one-touch close with E2E"
  WIN->>HW: "Dual-inverted enable and H-bridge close"
  HW-->>WIN: "Current above pinch threshold in 4 to 200 mm"
  HW->>WIN: "Independent comparator cut-off"
  WIN->>HW: "Reverse drive, lockout never disables anti-pinch"
  SRS->>LATCH: "CrashUnlockReq independent E2E"
  LATCH->>HW: "Unlock latch, keep child-lock interior inhibit"
  DIAG->>HW: "UDSonLIN 0x3C diagnostic read via rear NAD"
  HW-->>DIAG: "UDS 0x3D response with eFuse and pinch status"
```

Traces: `REQ-DCMRR-FN-001`, `REQ-DCMRR-FN-002`, `REQ-DCMRR-FN-003`, `REQ-DCMRR-SF-002`.

---

## 5. Per-SWC Design (3 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|
| `SWC-DCMRR-LATCH` | `SWC-BD-DCM-LATCH` + `SWC-BD-CHILDLOCK` | QM / ASIL-B crash unlock | Rear-right latch/lock actuation, ajar veto, child-lock supervision, crash-unlock respect |
| `SWC-DCMRR-WIN` | `SWC-BD-DCM-WIN` | ASIL-B *(HARA candidate ASIL A)* | Rear-right window H-bridge, eFuse supervision, Hall normalisation, dual-channel anti-pinch |
| `SWC-DCMRR-DIAG` | `SWC-BD-DCM-DIAG` | QM / security-critical | CAN FD ↔ LIN gateway, hierarchical UDSonLIN, NVM coding, Dem reporting |

### 5.1 `SWC-DCMRR-LATCH` — Rear Latch, Child Lock and Crash Unlock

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
  DRV --> ACT["Rear-right lock actuator"]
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

#### 5.1.3 Interaction sequence (child-lock respect on crash unlock)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "ECU-CH-SRS" as SRS
  participant "SWC-DCMRR-LATCH" as LATCH
  participant "Latch and child-lock hardware" as HW
  participant "Dem" as DEM
  BCM->>LATCH: "DDM_LockCmd with SecOC freshness"
  LATCH->>HW: "Sample primary secondary and child-lock switch"
  HW-->>LATCH: "Child lock engaged and latch fully latched"
  LATCH-->>BCM: "DoorStatus LOCKED and ChildLockState ACTIVE"
  SRS->>LATCH: "CrashUnlockReq independent E2E"
  LATCH->>HW: "Unlock latch, keep child-lock interior inhibit"
  HW-->>LATCH: "Latch released and child-lock unchanged"
  LATCH->>DEM: "Dem_SetEventStatus crash unlock activated"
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

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: `DDM_LockCmd`, `ChildLockCmd`, `CrashUnlockReq`, latch/child-lock/handle switches, current. Outputs: `DoorStatus`, `ChildLockState`, Dem events. Scheduling: 10 ms cyclic, 5 ms crash-unlock override *(illustrative)*. Calibration: 20 ms debounce, 350 ms actuation cap, 500 ms child-lock plausibility window *(illustrative)*. Failure modes: latch switch contradiction `B2210-01`, child-lock switch fault `B2210-03`, actuator stall `B2210-02`, E2E/SecOC reject `U0100` *(illustrative)* -> hold last safe latch/child-lock state, never bypass engaged child lock.

### 5.2 `SWC-DCMRR-WIN` — Rear Window Drive, eFuse and Anti-Pinch

**Responsibility.** Execute rear-right window motion in a 5 ms safety task with dual-channel current + Hall plausibility, hardware comparator cut-off, eFuse supervision and regulatory reversal; enforce driver window lockout on rear switches without ever disabling anti-pinch [Ref 9, Ref 10, Ref 11, Ref 12].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  WINCMD["CAN FD WinCmd and rear switch"] --> LOCKOUT["Driver window-lockout gate"]
  LOCKOUT --> E2E["E2EXf and command validity"]
  E2E --> EST["Pinch estimator and position model"]
  HALL["Hall edges and end-stop"] --> PL["Current and Hall plausibility"]
  CUR["Motor current shunt"] --> PL
  PL --> EST
  EFUSE["Door eFuse group independent of tailgate"] --> CUT["Hardware H-bridge cut-off"]
  HWCOMP["Independent current comparator"] --> CUT
  EST --> HB["Dual-inverted H-bridge drive"]
  CUT --> HB
  HB --> MOT["Rear-right window motor"]
  EST --> REV["Reversal timer and travel monitor"]
  REV --> HB
  EST --> DEM["Dem pinch Hall eFuse and lockout events"]
```

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms safety task entry"] --> NORM["Hall normalisation and NVM CRC valid"]
  NORM -->|"No"| SAFE["Inhibit one-touch and global close, keep local anti-pinch"]
  NORM -->|"Yes"| VOLT["Supply within valid sensing window"]
  VOLT -->|"No"| PARK["Park motor off, Dem supply DTC"]
  VOLT -->|"Yes"| FUSE["Door eFuse group healthy and not tripped"]
  FUSE -->|"No"| TRIP["Latch eFuse DTC, inhibit door motion only"]
  FUSE -->|"Yes"| LOCK["Window lockout active on rear switch"]
  LOCK -->|"Yes"| REJECT["Reject rear switch, keep driver master and anti-pinch"]
  LOCK -->|"No"| BUMP["Road bump vs pinch discrimination"]
  BUMP -->|"Pinch current above threshold"| CUT["Hardware cut-off and reverse within FHTI"]
  BUMP -->|"Hall or current implausible"| SAFE
  BUMP -->|"Normal"| THERM["Motor I2t thermal budget OK"]
  THERM -->|"No"| INHIBIT["Inhibit drive until cool-down, Dem thermal DTC"]
  THERM -->|"Yes"| DRIVE["Drive H-bridge with end-stop monitor"]
  CUT --> TRAVEL["Reopen >= market reversal travel"]
```

#### 5.2.3 Interaction sequence (eFuse trip and anti-pinch priority)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "SWC-DCMRR-WIN" as WIN
  participant "eFuse current Hall and comparator" as HW
  participant "Dem" as DEM
  BCM->>WIN: "WindowLockoutState ACTIVE and WinCmd close"
  WIN->>WIN: "Reject rear local switch, accept driver master global close"
  WIN->>HW: "Dual-inverted enable and H-bridge close"
  HW-->>WIN: "Hall position and motor current every 5 ms"
  HW-->>HW: "Independent comparator detects pinch current"
  HW->>WIN: "Hardware cut-off request"
  WIN->>HW: "Reverse drive for market travel >= 50 mm or >= 125 mm"
  HW-->>WIN: "eFuse trip on window group after stall"
  WIN->>DEM: "Dem_SetEventStatus eFuse trip with voltage current snapshot"
  WIN-->>BCM: "DoorEFuseStatus and PinchEvent status"
```

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "WIN_IDLE" as WIN_IDLE
  state "MANUAL_MOVE" as MANUAL_MOVE
  state "AUTO_CLOSE" as AUTO_CLOSE
  state "LOCKOUT_INHIBIT" as LOCKOUT_INHIBIT
  state "PINCH_REVERSE" as PINCH_REVERSE
  state "EFUSE_TRIP" as EFUSE_TRIP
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
  AUTO_CLOSE --> EFUSE_TRIP: "Door eFuse hardware trip"
  EFUSE_TRIP --> WIN_IDLE: "Fault cleared and 0x14 or ignition cycle"
  AUTO_CLOSE --> THERMAL_INHIBIT: "I2t or H-bridge thermal limit"
  THERMAL_INHIBIT --> WIN_IDLE: "Cool-down complete"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: `WinCmd`, rear/local switches, `WindowLockoutState`, Hall pulses, current shunt, eFuse status, supply voltage, NVM normalisation. Outputs: `WinPos`, `PinchEvent`, `DoorEFuseStatus`, Dem events. Scheduling: 5 ms safety task, WCET <= 30 % *(illustrative)*. Calibration: pinch current threshold and bump/temperature compensation over 9–16 V / −30 °C to +80 °C [Ref 12], eFuse trip curve, market reversal travel [Ref 9, Ref 10]. Failure modes: Hall stuck/no edges, motor open/short, eFuse trip, thermal shutdown, LIN timeout, supply below 9 V *(illustrative)* -> park motor off, inhibit auto-up/global close, retain local anti-pinch, DTC `B2210-11` / `B2210-04` / `U0140` *(illustrative)*.

### 5.3 `SWC-DCMRR-DIAG` — Rear LIN Gateway and UDSonLIN Diagnostics

**Responsibility.** Route CAN FD signals and UDS requests to/from `ZCU-RR` / front DCU commander and rear-right LIN NADs, supervise LIN schedule starvation, keep signed NVM coding/calibration, and gate protected writes behind `0x27` SecurityAccess or `0x29` Authentication [Ref 4, Ref 5, Ref 6].

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  CAN["CAN FD I-PDU and DoIP UDS"] --> PDUR["PduR and Dcm"]
  PDUR --> GATE["0x27 and 0x29 security gate"]
  GATE --> ROUTE["NAD and front drives rear router"]
  ROUTE --> LINIF["LinIf and LinTp 0x3C 0x3D"]
  LINIF --> LEAF["Rear-right LIN responders and front commander"]
  LEAF --> LINIF
  LINIF --> WDG["Schedule starvation supervisor"]
  WDG --> DEM["Dem and ECU-SY-SEC events"]
  NVM["NVM coding child-lock config eFuse curves and NAD table"] --> CRC["CRC and anti-rollback check"]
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

#### 5.3.3 Interaction sequence (hierarchical eFuse and DTC diagnosis)

```mermaid
sequenceDiagram
  participant "Tester via DoIP" as TST
  participant "ECU-SY-DCM and ZCU-RR" as ZCU
  participant "Front DCU commander" as FDCU
  participant "SWC-DCMRR-DIAG" as DIAG
  participant "Dem" as DEM
  TST->>ZCU: "DoIP routing activation and UDS 0x10 extended"
  ZCU->>FDCU: "Diagnostic gateway request to rear-right NAD"
  FDCU->>DIAG: "UDSonLIN 0x3C segmented request"
  DIAG->>DEM: "Read eFuse trip child-lock and pinch reversal snapshot"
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

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: CAN FD I-PDUs, DoIP/UDS frames, LIN frames, NVM coding, authentication proofs. Outputs: LIN signal/diagnostic frames, `DoorStatus`, `ChildLockState`, `DoorEFuseStatus`, Dem/security events. Scheduling: 10 ms cyclic + event-driven diagnostic task *(illustrative)*. Calibration: NAD table, LDF slots, P2 50 ms / P2* 5000 ms / S3 5000 ms *(illustrative)*. Failure modes: schedule starvation, NAD collision, checksum error, authentication bypass attempt, NVM CRC failure -> `LIMP_GW`, deny writes, hold last confirmed latch/child-lock/window state, `B2210-07` / `U0140` *(illustrative)*.

### 5.4 SWE.4 code-level design guard (illustrative C pattern, MISRA C:2025 / CERT C)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define DCMRR_ENABLE_OK      UINT16_C(0xA55Cu)
#define DCMRR_ENABLE_INVERSE UINT16_C(0x5AA3u)
#define DCMRR_PINCH_MAX_EVENTS  UINT8_C(20u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  child_lock_active;
    uint8_t  pinch_events;
} Dcmrr_PinchGateType;

static Dcmrr_PinchGateType g_dcmrr_gate = {
    DCMRR_ENABLE_OK, DCMRR_ENABLE_INVERSE, 0u, 0u, 0u
};

uint8_t Dcmrr_IsClosePermitted(const Dcmrr_PinchGateType *p,
                               uint8_t e2e_ok, uint8_t e2e_state,
                               uint8_t hall_ok, uint8_t efuse_ok)
{
    uint8_t permitted = 0u;
    if ((p != NULL) && (e2e_ok == 1u) && (e2e_state == 0u) &&
        (hall_ok == 1u) && (efuse_ok == 1u) &&
        (p->ok == DCMRR_ENABLE_OK) &&
        (p->inverse == DCMRR_ENABLE_INVERSE)) {
        /* Child-lock feedback is reported but never disables anti-pinch reversal. */
        permitted = 1u;
    }
    return permitted;
}

void Dcmrr_RecordPinchEvent(Dcmrr_PinchGateType *p)
{
    if ((p != NULL) && (p->pinch_events < DCMRR_PINCH_MAX_EVENTS)) {
        p->pinch_events++;
    }
}
/* On E2E/Hall/eFuse failure: hold last safe state, cut the H-bridge,
   call Dem_SetEventStatus, and never assert the dual-inverted enable word. */
```

Traces: `REQ-DCMRR-SF-002`, `REQ-DCMRR-FN-001`, `REQ-DCMRR-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Pinch threshold breach during close | Dual-channel current + Hall plausibility and independent hardware comparator | H-bridge cut-off and reversal within FHTI | `B2210-11` | `0x19`, `0x31` anti-pinch learn | `REQ-DCMRR-FN-001`, `REQ-DCMRR-SF-002` |
| Door eFuse overcurrent / trip | eFuse hardware comparator and current sense | Cut door window/lock group only, tailgate group unaffected | `B2210-04` | `0x19`, `0x22`, `0x31` eFuse check | `REQ-DCMRR-EN-003`, `REQ-DCMRR-SF-003` |
| Hall stuck, no edges or implausible speed | Edge-rate monitor vs current and power | Park motor off, inhibit auto-up and global close | `B2210-12` | `0x19`, `0x22`, `0x31` normalisation | `REQ-BODY-WIN-007`, `REQ-DCMRR-SF-003` |
| Child-lock switch contradiction | Independent child-lock feedback plausibility for 500 ms | Report `ChildLockState UNKNOWN`, preserve interior inhibit | `B2210-03` | `0x19`, `0x22` | `REQ-DCMRR-FN-002`, `REQ-DCMRR-FN-003` |
| Latch primary/secondary contradiction | 20 ms debounce and state plausibility | Report `AJAR_UNKNOWN`, veto lock | `B2210-01` | `0x19`, `0x22` | `REQ-DCMRR-FN-001` |
| Lock actuator stall or overcurrent | Bounded 350 ms timer and current cut-off | De-energise actuator, keep manual latch access | `B2210-02` | `0x19`, `0x14` | `REQ-BODY-DOOR-009` |
| Supply below valid sensing window | ADC supply monitor and LV 124 profile | Inhibit auto-up, park motor, set supply DTC | `B2210-05` | `0x19`, `0x22` | `REQ-BODY-WIN-010` |
| E2E/SecOC replay or MAC mismatch | PduR/CSM freshness and RTE E2EXf status | Reject PDU, hold last safe state, log event | `U0100` | `0x19`, `0x27` gate | `REQ-DCMRR-SE-001` |
| LIN starvation or NAD collision | Commander schedule watchdog | `LIMP_GW`, hold last confirmed door/child-lock state | `B2210-07`, `U0140` | UDSonLIN `0x3C`/`0x3D`, `0x19` | `REQ-DCMRR-DI-002` |
| NVM coding or calibration CRC invalid | Double-buffer CRC and anti-rollback counter | Safe coding, inhibit auto-up and writes | `B2210-05` | `0x31` restore calibration | `REQ-DCMRR-CF-001` |

---

## Reality Cross-Check

- **Front-drives-rear and hierarchical LIN gateways.** Production 2-DCU / 4-DCU door architectures and rear door-zone ICs support front-drives-rear LIN topologies [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1, G-02 [Ref 14, Ref 15]. ISO 14229-7 requires the LIN master to handle signal-based slave faults and act as diagnostic application gateway, so `ZCU-RR` routes DoIP/UDS to the front DCU or rear commander rather than assume direct leaf access (G-10).
- **Regulatory split and tailgate exclusion.** UN R21 5.8.3.1 / GB 11552 4.8.3.1 require reversal before 100 N in 4–200 mm with >= 50 mm more open; FMVSS 118 S5.1/S5.2 requires reversal before 100 N or rod contact with >= 125 mm more open or 200 mm rod clearance; UN R21 5.8.4.2 prohibits rear window lockout from overriding auto-reverse; UN R11 6.3.2 / 49 CFR 571.206 S4.3.1 govern child locks [Ref 9, Ref 10, Ref 12]. FMVSS No. 118 explicitly does **not** apply to power-operated liftgates per NHTSA interpretation [Ref 18], so `ECU-BD-PTG` pinch limits (QC/T 1210-2024 <= 50 N strip / <= 150 N bottom) must never be mixed with rear door-window limits. Published HARA rates unintended closing ASIL A [Ref 11], so catalogue ASIL-B is *(illustrative)* pending OEM HARA (G-03).
- **µA quiescent budget vs 01c mA allocation.** Target < 100 uA per 12 V ECU [Ref 13] and LV 124 E-19 <= 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 16] conflict with the 01c < 1–2 mA per-module assumption; `ZCU-RR` must allocate the µA budget across rear-right door, tailgate and kick sensor without an undocumented mA-class exemption (G-01).
- **AUTOSAR mechanism precision.** E2EXf is invoked by the RTE and requires the receiving SWC to evaluate the check return code [Ref 2]; SecOC integrates at PduR with CSM and an external Freshness Manager [Ref 3]; `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 4]; `0x3C`/`0x3D` diagnostic frames always use classic checksum [Ref 5].
- **ISO 21448:2022 SOTIF for bump-vs-pinch inference.** Unintended closing or missed reversal caused by road-bump misclassification, temperature/ageing drift or pinch-strip blind spots is an intended-functionality hazard without an E/E fault; complement ISO 26262 with ISO 21448:2022 trigger-condition and scenario-based verification ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26), while UN R21 / FMVSS 118 / GB 11552 / QC/T 1210-2024 force and reversal limits remain performance acceptance criteria, not ASIL assignments.
- **Open calibration ledger.** Confirm OEM HARA ASIL A vs B and FHTI from 100 N / 4–200 mm bench traces; eFuse group separation from `ECU-BD-PTG`; child-lock feedback plausibility window; current/Hall thresholds and bump-vs-pinch discrimination over −30 °C to +80 °C; market reversal travel; E-19 exemption vs µA budget; front-drives-rear NAD/schedule ownership and gateway routing; `0x27`/`0x29` key provisioning and SecOC freshness sync; production DID/RID/DTC numbers; 24 V code E qualification.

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
18. NHTSA. [Power liftgate interpretation of FMVSS No. 118](https://www.nhtsa.gov/interpretations/powerliftgate) (accessed 2026-12-26).

