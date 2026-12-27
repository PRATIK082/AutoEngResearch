# ECU-BD-DCM-FR ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-dcm-fr.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-dcm-fr.md).

# ECU-BD-DCM-FR — Door Control Module — Front Right: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-DCM-FR` · **Canonical name:** Door Control Module — Front Right · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `WEB-B`, hosted in `ZCU-FR`, `S32K3` SoC class, LIN + CAN FD, ASIL-B *(illustrative pending OEM HARA)*, placement `ZCU` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [sibling BCM dossier](./ecu-bd-bcm.md).

**Evidence convention.** Every numeric value is tied to a cited URL in [References](#references) (all accessed 2026-12-26) or explicitly marked *(illustrative)* / *(assumption)*. ASIL-B is the catalogue allocation, not a certified rating; published power-window HARA literature finds ASIL A for "avoid unintended closing" [Ref 12], so OEM HARA must confirm the final ASIL. DTC hex codes, NADs, Lin schedule slots, task periods and current thresholds are *(illustrative)* unless quoted from a standard.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-DCM-FR` is the **front-right door control function**: a logical ECU deployed as a persistent door-zone smart edge node / `ZCU-FR` I/O partition with its own local H-bridge and sensing island [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1, G-02. It owns right-front latch and lock actuation, ajar/half-latch qualification, one-touch window lift with local anti-pinch reversal, passenger mirror fold/heating commands and right-side LIN commander duties toward leaf smart-window or rear-right nodes in a front-drives-rear topology [Ref 15, Ref 16].

1. **Boot and normalisation.** HSM-verified A/B image boots AUTOSAR CP R24-11. `SWC-DCMFR-WIN` reconstructs Hall position from CRC-checked double-buffered NVM; absent or corrupt NVM forces `WIN_UNNORMALISED`, inhibits one-touch close and global close, and keeps anti-pinch active for manual motion *(assumption)*.
2. **Authority and message validation.** CAN FD I-PDUs from `ECU-BD-BCM` / `ECU-BD-PEPS` are checked by SecOC (MAC + freshness) at PduR and E2EXf (CRC + counter + Data-ID) at RTE [Ref 1, Ref 2, Ref 3]. The independently E2E-monitored `CrashUnlockReq` from `ECU-CH-SRS` dominates comfort authentication; an absent heartbeat never asserts unlock [D4 derivation](../domains/04-body-comfort-lighting.md) §5.9.
3. **Latch and ajar veto.** `SWC-DCMFR-LATCH` samples primary/secondary latch switches and handle debounce (20 ms *(illustrative)*), drives bounded lock/unlock actuation (350 ms *(illustrative)* with current cut-off), and reports `AJAR`, `AJAR_UNKNOWN` or `LOCKED` over LIN and CAN FD so walk-away locking is vetoed on any unlatched state (`REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-015`).
4. **Local anti-pinch loop.** Window close executes in a 5 ms safety task entirely inside the door I/O island: motor current, Hall edge rate and end-of-travel signature are plausibility-checked; a threshold breach cuts the H-bridge and commands reversal within FHTI <= 200 ms *(illustrative)*, never depending on `HPC-CENTRAL` or 1000BASE-T1 [Ref 9, Ref 10, Ref 11, Ref 12].
5. **Mirror and convenience integration.** On valid `LockState` and `MirrorFoldCmd`, the door function commands fold/unfold, electrochromic dimming and mirror heating with eFuse supervision and thermal foldback; fold obstruction stops the fold motor and reports a Dem event.
6. **Hierarchical diagnostics.** `SWC-DCMFR-DIAG` acts as UDSonLIN responder on `0x3C`/`0x3D` toward `ZCU-FR` and as LIN commander to right-side leaf NADs where the front-drives-rear topology is coded [Ref 5, Ref 6]; protected `0x2E`/`0x2F`/`0x31` operations require `0x27` SecurityAccess or `0x29` Authentication [Ref 4, Ref 6].
7. **Sleep, wake and shedding.** Wake qualification of LIN dominant pulse (250 us–5 ms, normative [Ref 7]) and local switch matrix occurs in the SBC before MCU wake; parked supply target < 100 uA at 12 V *(sourced target)* [Ref 14]; on cold-crank shed the mirror heater and convenience loads drop while latch state and anti-pinch remain available.

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-DCM-FR` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional / local safety island.** Anti-pinch reversal and H-bridge cut-off stay local in the door node with FHTI <= 200 ms *(illustrative)*; no separate central safety ECU is created [D4 derivation](../domains/04-body-comfort-lighting.md) §1, G-03. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Right-front door H-bridges, latch switches, hall/current conditioning and LIN commander channel are physically near the harness in `ZCU-FR` / door edge node [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; production DCUs persist [Ref 15, Ref 16]. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Global close policy, welcome choreography and OTA campaign control stay on `HPC-CENTRAL`; `ECU-BD-DCM-FR` executes authenticated commands and holds last safe state on timeout. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** `ZCU-FR` reset or Ethernet loss cannot hot-swap the front-right door power stages to `ZCU-FL` without duplicated H-bridges; latch state is mirrored as logic and the crash-unlock path remains local [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy door ECU binaries may persist on CAN FD during phased migration; no new DCM-FR function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FR` I/O island with persistent front-right door control electronics; LIN commander toward right-side leaf nodes in front-drives-rear variants [catalogue baseline; Ref 15, Ref 16]. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep safety core and SBC watchdog *(assumption)*; door-zone integrated ICs with CAN FD + LIN transceivers and H-bridges are production-real [Ref 16]. |
| **Software stack** | AUTOSAR CP R24-11: Application SWCs → RTE → `Com`, `PduR`, `CanIf`, `LinIf`, `CanTp`, `LinTp`, `SecOC`, `E2EXf`, `Dcm`, `Dem`, `NvM`, `WdgM`, `FiM` → MCAL `Mcu`, `Fls`, `Can`, `Lin`, `Adc`, `Dio`, `Pwm`, `Gpt` [Ref 1, Ref 2, Ref 3, Ref 4]. |
| **Networks** | CAN FD zone/trunk (ISO 11898-1/-2, little-endian payloads unless contract states otherwise) with SecOC + E2EXf; LIN 2.2A / ISO 17987 sub-bus 1–20 kbit/s (19.2 kbit/s typical), 1–8 data bytes, enhanced checksum for signal frames and classic checksum for diagnostic frames `0x3C`/`0x3D` [Ref 5, Ref 6, Ref 7]; UDSonLIN NAD 0x01–0x7D physical, 0x7E functional single-frame only [Ref 5]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 code A 6–16 V continuous, 18 V / 60 min long-term overvoltage, 26 V / `60 ± 6` s jump start, load dump test A or B per vehicle electrical architecture [Ref 8]; QC/T 1210-2024 anti-pinch operating window 9–16 V and −30 °C to +80 °C [Ref 13]. |
| **Quiescent / output current** | Target < 100 uA per 12 V ECU parked *(sourced target)* [Ref 14]; LV 124 E-19 closed-circuit <= 0.1 mA averaged over 12 h at `T <= 40 °C` and <= 0.2 mA above +40 °C for wake-capable Terminal 30 supply [Ref 18]; E-22 outputs withstand >= 3× nominal load for 30 min at `Tmax` [Ref 18]. 01c mA-class < 1–2 mA module allocation is superseded by the µA budget [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. |
| **Thermal / EMC** | H-bridge junction derate at 110 °C and thermal cut-off at 125 °C *(illustrative)*; window motor I2t thermal model per `REQ-BODY-WIN-006`; ISO 16750-2 excludes EMC [Ref 8], so emissions/immunity are qualified under CISPR 25, ISO 11452 and UN R10 [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for pinch protection and crash unlock; ASIL A candidate from published power-window HARA [Ref 12]; ISO/SAE 21434 TARA-driven SecOC freshness, diagnostic authentication and HSM key storage *(assumption)* [Ref 3, Ref 17]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-DCM-FR` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Manual fold mirror, no mirror heat, 2-door LIN cluster, front-drives-front only | `SWC-DCMFR-LATCH` disables fold/heat channels at NVM configuration gate; `SWC-DCMFR-DIAG` reduced NAD table |
| `VAR-PSUV-001` (premium SUV) | Power fold + dimming + heat, one-touch auto-up with global close, front-drives-rear LIN command | Full `SWC-DCMFR-WIN` anti-pinch learning and `SWC-DCMFR-DIAG` hierarchical UDSonLIN gateway |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, reinforced lock actuator duty, no passenger one-touch auto-up | 24 V eFuse trip curve, ISO 16750-2 code E qualification, anti-pinch retained for any powered closing |

### 1.5 Diagram — logical and physical front-right door topology

```mermaid
flowchart LR
  HPC["HPC-CENTRAL comfort policy"] -->|"1000BASE-T1 SOME-IP"| ZFR["ZCU-FR and DCM-FR I/O island"]
  BCM["ECU-BD-BCM and ECU-BD-PEPS"] -->|"CAN FD SecOC and E2EXf"| ZFR
  SRS["ECU-CH-SRS crash signal"] -->|"CAN FD independent E2E"| ZFR
  ZFR --> LATCH["Front-right latch lock and ajar switches"]
  ZFR --> WIN["Passenger window H-bridge Hall and current"]
  ZFR --> MIR["Mirror fold dim and heater outputs"]
  ZFR -->|"LIN 2.2A commander 19.2 kbit/s"| LEAF["Right-side smart window and rear-right leaf NADs"]
  LEAF -->|"0x3C and 0x3D UDSonLIN"| ZFR
  ZFR -->|"DoorStatus WinPos PinchEvent"| BCM
```

### 1.6 Diagram — power path, local safety loop and redundancy boundary

```mermaid
flowchart TB
  KL30["KL30 battery feed"] --> EFUSE["eFuse and door power distribution"]
  EFUSE --> SBC["SBC watchdog and wake qualification"]
  SBC --> MCU["S32K3 MCU 5 ms safety task"]
  MCU -->|"Dual-inverted enable"| HB["Window and lock H-bridges"]
  KL30 --> HB
  SHUNT["Current shunt Hall edges and end-stop"] -->|"Independent hardware comparator"| CUT["Hardware H-bridge cut-off"]
  SHUNT -->|"ADC and GPT acquisition"| MCU
  MCU -->|"Reversal command within FHTI"| HB
  CUT --> HB
  ZFL["ZCU-FL peer logic mirror"] -.->|"Logic state only no I/O swap"| MCU
  SRS -->|"CrashUnlockReq bypasses comfort auth"| MCU
```

Traces: `REQ-BD-SF-002`, `REQ-BD-EN-005`, `REQ-BODY-WIN-002`, `REQ-BODY-DOOR-028`.

---

## 2. Use-Case Catalogue (6 `UC-DCMFR-*`)

All ASIL tags, debounce values and budgets are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-DCMFR-01` | Authenticated front-right lock/unlock with ajar veto | `DDM_LockCmd` with valid SecOC + E2E; KL30 present | `SWC-DCMFR-LATCH` | QM policy, ASIL A local veto | Bounded 350 ms lock drive, `LOCKED` or `VETO_AJAR` reported within 300 ms | `UC-BD-01`, `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-014` |
| `UC-DCMFR-02` | One-touch window close with anti-pinch reversal | Passenger switch or authenticated global close, KL15 RUN, normalised | `SWC-DCMFR-WIN` | ASIL-B *(illustrative; HARA candidate ASIL A)* | Stop and reverse before 100 N in 4–200 mm; reopen >= 50 mm UN R21 or >= 125 mm FMVSS 118 | `UC-BD-02`, `REQ-BODY-WIN-001`, `REQ-BODY-WIN-002` |
| `UC-DCMFR-03` | Crash unlock and closure-motion inhibition | E2E-valid `CrashUnlockReq` from `ECU-CH-SRS` | `SWC-DCMFR-LATCH`, `SWC-DCMFR-WIN` | ASIL-B escape path *(illustrative)* | Bypass comfort auth, unlock latch within FTTI, inhibit window close and mirror fold | `UC-BD-10`, `REQ-BODY-DOOR-028`, `REQ-BD-FN-004` |
| `UC-DCMFR-04` | Front-drives-rear LIN gateway and UDSonLIN service | Authorised tester via DoIP/CAN FD to `ZCU-FR`, then UDSonLIN NAD | `SWC-DCMFR-DIAG` | QM / security-critical | `0x3C`/`0x3D` segmented transport, `0x27`/`0x29` gate for `0x2E`/`0x2F`/`0x31`, schedule starvation detection | `UC-BD-12`, `REQ-BD-DI-002`, `REQ-BODY-WIN-008` |
| `UC-DCMFR-05` | Mirror fold, dim and heat with obstruction cut-off | `LockState` or `MirrorFoldCmd`, eFuse group healthy | `SWC-DCMFR-LATCH` | QM / ASIL-B fold pinch *(illustrative)* | Fold stop on obstruction, thermal foldback on heater, Dem event | `REQ-BD-IF-005`, `REQ-BD-EN-003` |
| `UC-DCMFR-06` | Parked µA sleep, LIN wake and cold-crank recovery | Terminal 15 OFF, LIN wake pulse 250 us–5 ms or crank dip | `SWC-DCMFR-DIAG`, `SWC-DCMFR-LATCH` | QM / ASIL-B latch state retention | < 100 uA parked *(sourced target)*, no unplanned wake, inhibit auto-up below 9 V and resync on recovery | `UC-BD-11`, `REQ-BODY-WIN-010`, `REQ-BODY-DOOR-026` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-DCMFR-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*` and `SCN-BODY-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMFR-FN-001` | SWE.1 | `**Implements**:` `REQ-BODY-WIN-002` — while closing the front-right window, the module shall detect an obstacle and stop and reverse before squeezing force reaches 100 N anywhere in the 4–200 mm opening zone, reopening to initial position, >= 50 mm more open (UN R21) or >= 125 mm more open (FMVSS 118), with anti-pinch active on manual, one-touch and global close [Ref 9, Ref 10, Ref 11]. | Normative pinch protection for the passenger window. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-WIN-001`, `REQ-BODY-WIN-002`, `UC-BD-02` | Bench force-deflection rod test with 10 +/- 0.5 N/mm and >= 65 N/mm rods, HIL and vehicle witness | `UC-DCMFR-02` |
| `REQ-DCMFR-FN-002` | SWE.1 | On `DDM_LockCmd` with valid SecOC/E2E, the module shall drive the front-right lock actuator within 350 ms *(illustrative)*, report `LOCKED` / `UNLOCKED` / `VETO_AJAR`, and suppress lock if the latch is not fully latched or its state is `AJAR_UNKNOWN` [Ref 3]. | Prevent lock-on-ajar and misleading lock confirmation. | QM / P1 (local veto ASIL A *(illustrative)*) | `REQ-BODY-DOOR-001`, `REQ-BODY-DOOR-014`, `REQ-BODY-DOOR-015` | HIL latch-state matrix with forced `AJAR_UNKNOWN` | `UC-DCMFR-01` |
| `REQ-DCMFR-FN-003` | SYS.1 | On E2E-valid `CrashUnlockReq`, the module shall bypass comfort authentication, unlock the front-right latch, inhibit closing motion and mirror fold, and hold the unlock request until confirmed or calibrated timeout [Ref 3]. | Post-crash escape and injury avoidance. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-DOOR-028`, `REQ-BD-FN-004`, `UC-BD-10` | Crash-signal HIL and vehicle escape test | `UC-DCMFR-03` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMFR-PT-001` | SYS.2 | Detection-to-reversal-command shall complete within 100 ms *(assumption)* and the full local anti-pinch reaction interval (FHTI) within <= 200 ms *(illustrative)* inside the door I/O island, with no dependence on `HPC-CENTRAL` or Ethernet availability. | Keep pinch reaction bounded and local to the actuator. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-WIN-002`, `REQ-BD-PT-001`, `HAZ-BD-001` | HIL worst-case latency with Ethernet severed and bench force trace | `UC-DCMFR-02` |
| `REQ-DCMFR-PT-002` | SWE.2 | `SWC-DCMFR-WIN` shall run in a 5 ms cyclic safety task, `SWC-DCMFR-LATCH` in a 10 ms task and `SWC-DCMFR-DIAG` in a 10 ms task with WCET <= 30 % of each period *(illustrative)*; LIN commander schedule 19.2 kbit/s typical within 1–20 kbit/s, 20–100 ms slots and 150 ms frame timeout *(illustrative)* [Ref 5, Ref 7]. | Deterministic isolation of safety-relevant runnables. | ASIL-B *(illustrative)* / P1 | `REQ-BD-PT-002`, `REQ-BD-PT-003`, `REQ-BODY-WIN-009` | WCET measurement, LDF static audit and bus schedule trace | `UC-DCMFR-01`, `UC-DCMFR-04` |
| `REQ-DCMFR-PT-003` | NFR | Door-FR-attributable parked current shall meet < 100 uA at 12 V *(sourced target)* [Ref 14] and LV 124 E-19 <= 0.1 mA averaged over 12 h at `T <= 40 °C` (<= 0.2 mA above +40 °C) for wake-capable KL30 supply [Ref 18]; any OEM mA-class exemption shall be documented. | Prevent battery discharge during parking. | QM / P2 | `REQ-BODY-DOOR-026`, `REQ-BD-PT-004` | E-19 closed-circuit bench measurement after 2 h and 12 h soak | `UC-DCMFR-06` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMFR-SF-001` | SYS.1 | Safety Goal: prevent pinch/trap injury during front-right powered closing and preserve emergency unlock under single-point faults; ASIL determined by OEM HARA, catalogue allocation ASIL-B *(illustrative)*, published HARA literature indicates ASIL A for unintended closing [Ref 12]. | ISO 26262 concept-phase safety goal from severity, exposure and controllability [Ref 11]. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-001`, `HAZ-BD-001`, `REQ-BODY-WIN-002` | HARA review, FTA and FMEDA sign-off | `UC-DCMFR-02`, `UC-DCMFR-03` |
| `REQ-DCMFR-SF-002` | SYS.2 | TSR: dual-channel plausibility of motor current and Hall/pinch feedback shall trigger independent hardware H-bridge cut-off and reversal within FHTI <= 200 ms *(illustrative)*; dual-inverted enables and SBC watchdog supervise the output path; safe state = motor off, latch mechanically operable. | Single-sensor stuck-at or software fault must not defeat anti-pinch [D4 derivation](../domains/04-body-comfort-lighting.md) §5.2. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-002`, `REQ-BODY-WIN-007`, `REQ-BODY-DOOR-009` | Fault injection on current shunt, Hall, eFuse and watchdog | `UC-DCMFR-02`, `UC-DCMFR-06` |
| `REQ-DCMFR-SF-003` | SWE.1 | SSR: on E2E/SecOC rejection, supply below 9 V *(illustrative)*, Hall fault or LIN timeout (150 ms *(illustrative)* / 300 ms per `REQ-BODY-WIN-009`), the module shall de-energise affected motion outputs, inhibit one-touch and global close, keep anti-pinch valid for permitted motion, hold last safe latch state and report Dem immediately. | Fail-safe rather than fail-dangerous on sensor, supply and communication loss; ISO 26262-9 FFI with QM comfort runnables [Ref 12]. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-WIN-007`, `REQ-BODY-WIN-010`, `REQ-BODY-DOOR-009`, `REQ-BD-SF-003` | Unit fault injection and integration HIL | `UC-DCMFR-02`, `UC-DCMFR-06` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMFR-SE-001` | SYS.2 | `DDM_LockCmd`, `WinCmd` and `MirrorFoldCmd` I-PDUs shall carry SecOC MAC + freshness value at PduR and E2EXf CRC/counter/Data-ID at RTE; replay, MAC mismatch or freshness rollback shall be rejected and logged without changing door state [Ref 2, Ref 3]. | Door locks and powered closures are externally reachable attack surfaces. | Security P1 *(assumption)* | `REQ-BODY-DOOR-010`, `REQ-BD-SE-002` | SecOC negative test with replayed, truncated and stale PDUs | `UC-DCMFR-01`, `UC-DCMFR-02` |
| `REQ-DCMFR-SE-002` | SWE.1 | Protected UDS writes to pinch thresholds, Hall normalisation, NAD tables and actuator-control `0x2F` shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM storage with anti-rollback counter [Ref 4, Ref 17]. | Block unauthorised calibration and physical actuation via diagnostics. | Security P1 *(assumption)* | `REQ-BODY-DOOR-010`, `REQ-BD-SE-003`, `REQ-BODY-WIN-008` | UDS authentication bypass test and signed-rollback test | `UC-DCMFR-04` |
| `REQ-DCMFR-SE-003` | SWE.2 | The module shall reject duplicate LIN NAD responses, unauthenticated UDSonLIN writes and unauthenticated SOME/IP service offers; security events shall be forwarded to `ECU-SY-SEC` without exporting key material. | Bound diagnostic and service attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004`, `REQ-BODY-DOOR-021` | Fuzz test on UDSonLIN, CAN FD and diagnostic gateway | `UC-DCMFR-04` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMFR-DI-001` | SYS.2 | The front-right door function shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` layers 5–7 and `Dem` event storage; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 4, Ref 6]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BODY-WIN-008`, `REQ-BODY-DOOR-025`, `REQ-BD-DI-001` | UDS conformance suite and timing measurement | `UC-DCMFR-04` |
| `REQ-DCMFR-DI-002` | SWE.2 | UDSonLIN segmented transport shall use `0x3C` Master Request and `0x3D` Slave Response with classic checksum, physical NAD 0x01–0x7D, go-to-sleep NAD 0x00 and functional NAD 0x7E single frame only; where DCM-FR commands right-side leaf NADs, `ZCU-FR` shall route DoIP/UDS to the DCU as diagnostic gateway and detect schedule starvation [Ref 5, Ref 6, D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-10]. | Reach leaf nodes behind hierarchical LIN gateways. | QM / P1 | `REQ-BD-DI-002`, `REQ-BODY-WIN-009` | Multi-frame ZCU-to-DCU-to-leaf gateway and starvation test | `UC-DCMFR-04` |
| `REQ-DCMFR-DI-003` | SWE.3 | DTCs shall store snapshot of battery voltage, ambient/junction temperature, motor current, Hall position, latch state and LIN node state for pinch reversal count, stall, open/short load, Hall fault, `U0140` lost communication and SecOC anomaly *(DTC hex codes illustrative)*; `0x31` shall cover window normalisation and anti-pinch learning with checksummed NVM result [Ref 4, Ref 6]. | Traceable diagnosis and EOL calibration. | QM / ASIL-B *(illustrative)* / P2 | `REQ-BODY-WIN-008`, `REQ-BODY-DOOR-008`, `REQ-BD-DI-003`, `REQ-BD-DI-004` | Fault injection plus `0x19` snapshot readback and `0x31` EOL run | `UC-DCMFR-02`, `UC-DCMFR-04` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMFR-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent mirror/one-touch outputs at a configuration gate rather than by unconditional software branching; invalid CRC defaults to safe coding. | One binary across variants with deterministic safe fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix and NVM CRC corruption test | `UC-DCMFR-05` |
| `REQ-DCMFR-CF-002` | SWE.2 | LDF, NAD tables, commander/responder roles and schedule slots shall be generated from the canonical D4 topology with unique NAD per responder; front-drives-rear commander role is a configuration option, not a hard-coded fork [Ref 5, Ref 7]. | Avoid frame collision and diagnostic mis-addressing. | QM / P1 | `REQ-BD-CF-002`, `REQ-BODY-WIN-009` | LDF static audit and bus trace | `UC-DCMFR-04` |
| `REQ-DCMFR-CF-003` | SWE.3 | Market coding shall select UN R21 / GB 11552 / QC/T 1210-2024 reversal travel >= 50 mm or FMVSS 118 S5.2 >= 125 mm / 200 mm rod clearance by data [Ref 9, Ref 10, Ref 11, Ref 13]; 24 V `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 8]. | Regulatory compliance by configuration without forking safety mechanisms. | ASIL-B *(illustrative)* / P1 | `REQ-BODY-WIN-002`, `REQ-BD-CF-003` | Market-coding regression and 24 V bench test | `UC-DCMFR-02` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMFR-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 little-endian payloads unless a service contract states otherwise, with `E2EXf` via RTE and SecOC MAC + freshness on lock, window and mirror commands [Ref 2, Ref 3]. | Interoperable, tamper-evident zone communication. | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-DCMFR-01`, `UC-DCMFR-03` |
| `REQ-DCMFR-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with protected identifier, enhanced checksum for 2.x responders and payload counter on motion/lock frames *(illustrative)*; diagnostic frames `0x3C`/`0x3D` always use classic checksum [Ref 5, Ref 7]. | Detect corrupted or stale LIN data. | ASIL-B *(illustrative)* / P1 | `REQ-BODY-WIN-009`, `REQ-BD-IF-003` | LIN conformance and checksum/counter fault injection | `UC-DCMFR-01`, `UC-DCMFR-04` |
| `REQ-DCMFR-IF-003` | SWE.1 | `DoorStatus`, `WinPos`, `PinchEvent`, `ChildLockState` and `MirrorStatus` shall publish on CAN FD with E2E Profile 1/2 and event/20–100 ms cycles; `CrashUnlockReq` carries independent E2E and top priority over comfort authentication; timeout 300 ms *(illustrative)* holds last safe state [Ref 3]. | Preserve safe state on service loss and crash dominance. | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-004`, `REQ-BODY-DOOR-007`, `REQ-BODY-DOOR-028` | Network fault injection and E2E status check | `UC-DCMFR-03` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-DCMFR-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start and load dump test A or B per vehicle architecture; 24 V variant uses code E 10–32 V [Ref 8]; anti-pinch sensing validity shall be guaranteed over QC/T 1210-2024 9–16 V and −30 °C to +80 °C [Ref 13]. | Electrical stress survival without unsafe window motion. | ASIL-B *(illustrative)* / P0 | `REQ-BODY-WIN-010`, `REQ-BD-EN-001` | ISO 16750-2 and QC/T 1210-2024 lab qualification | `UC-DCMFR-02`, `UC-DCMFR-06` |
| `REQ-DCMFR-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 Part I E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 18]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 8]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC chamber reports | `UC-DCMFR-05`, `UC-DCMFR-06` |
| `REQ-DCMFR-EN-003` | HWE | H-bridges and mirror/lock drivers shall derate on junction-temperature rise and cut back before thermal shutdown *(110 °C derate / 125 °C cut-off illustrative)*, implement motor I2t thermal protection [Ref 12], and survive LV 124 E-22 3× nominal for 30 min at `Tmax` [Ref 18]. | Prevent thermal damage and sudden loss of pinch protection. | ASIL-B *(illustrative)* / P1 | `REQ-BODY-WIN-006`, `REQ-BD-EN-003` | Thermal chamber load test and eFuse trip measurement | `UC-DCMFR-02`, `UC-DCMFR-05` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement and gate relation | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-DCMFR-001` | `**Implements**:` `DOM-BD-001` — D4 domain intent for front-right access, anti-pinch, mirror comfort, µA parked sleep and diagnostics | `ATP-DCMFR-001` (Acceptance Test Plan) | Vehicle-level UN R21, FMVSS 118, GB 11552 and customer acceptance | `REQ-DCMFR-FN-001`..`003` | **Status**: Approved |
| `SYS.1` | `SYS1-DCMFR-001` | `**Implements**:` `SYS1-BD-001` — vehicle safety goal: pinch <= 100 N in 4–200 mm [Ref 9, Ref 10, Ref 11] and crash unlock | `ATP-DCMFR-002` (Vehicle Acceptance) | HARA validation, force-rod bench witness, escape test | `REQ-DCMFR-FN-001`, `REQ-DCMFR-SF-001` | **Status**: Approved |
| `HAZ` | `HAZ-DCMFR-001` | `**Implements**:` `HAZ-BD-001` — HARA / FTA / FMEA for unintended close, pinch sensor stuck-at, latch contradiction and mirror fold | `ATP-DCMFR-002`, `STP-DCMFR-001` | ISO 26262 hazard review, FMEDA, ASIL A vs B confirmation [Ref 12] | `REQ-DCMFR-SF-001`..`003` | **Status**: Approved |
| `SYS.2` | `SYS2-DCMFR-001` | `**Implements**:` `HAZ-DCMFR-001`, `SYS2-BD-001` — allocation to `ZCU-FR`, CAN FD + LIN, FHTI <= 200 ms *(illustrative)*, SecOC/E2EXf, G2 + G1 | `STP-DCMFR-001` (System Test Plan) | HIL network fault injection, FHTI timing, hierarchical LIN gateway, crank dips | `REQ-DCMFR-PT-001`, `REQ-DCMFR-SF-002`, `REQ-DCMFR-IF-001` | **Status**: Approved |
| `HWE` | `HWE-DCMFR-001` | `**Implements**:` `SYS2-DCMFR-001` — dual H-bridges, shunt/Hall conditioning, independent comparator cut-off, SBC watchdog, LV 124 / ISO 16750-2 limits | `STP-DCMFR-002` (Hardware Integration Test) | Bench short circuit, E-19/E-22, thermal derate, EMC pre-scan | `REQ-DCMFR-EN-001`..`003`, `REQ-DCMFR-PT-003` | **Status**: Approved |
| `SWE.1` | `SWE1-DCMFR-001` | `**Implements**:` `SWE1-BD-001` — software safety/security requirements, dual-inverted enables, E2E check return handling, crash dominance, shed priority, FFI | `ITP-DCMFR-001` (Software Integration Test Plan) | SiL/vECU E2E, SecOC, safety mechanism and diagnostic verification | `REQ-DCMFR-SF-003`, `REQ-DCMFR-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-DCMFR-001` | `**Implements**:` `SWE1-DCMFR-001` — AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 5/10 ms scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..4] | `ITP-DCMFR-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-DCMFR-PT-002`, `REQ-DCMFR-DI-002`, `REQ-DCMFR-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-DCMFR-001` | `**Implements**:` `SWE2-DCMFR-001` — module design: per-SWC state machines, 20 ms latch debounce, pinch estimator, bounded actuation, error return codes | `UTP-DCMFR-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-DCMFR-DI-003`, `REQ-DCMFR-CF-003`, `REQ-DCMFR-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-DCMFR-001` | `**Implements**:` `SWE3-DCMFR-001` — static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted enable word and Dem call | `UTP-DCMFR-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-DCMFR-SF-002`, `REQ-DCMFR-SE-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-DCMFR-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-DCMFR-001`/`002`, `HAZ-DCMFR-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-DCMFR-001`, `STP-DCMFR-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-DCMFR-001` | HARA / FTA / FMEA for pinch, latch and mirror | Feeds `SYS1-DCMFR-001` Safety Goal and `SYS2-DCMFR-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-DCMFR-001`, `ITP-DCMFR-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-DCMFR-001`, `UTP-DCMFR-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-DCMFR-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `HAZ` <-> `SYS.2` <-> `HWE` <-> `SWE.1`..`SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.3 Diagram — global close, pinch reversal and UDSonLIN interaction

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "ECU-CH-SRS" as SRS
  participant "SWC-DCMFR-LATCH" as LATCH
  participant "SWC-DCMFR-WIN" as WIN
  participant "H-bridge and sensors" as HW
  participant "SWC-DCMFR-DIAG" as DIAG
  participant "Dem and Tester" as DEM
  BCM->>LATCH: "DDM_LockCmd with SecOC MAC and E2E"
  LATCH->>HW: "Sample latch primary and secondary with 20 ms debounce"
  HW-->>LATCH: "Latch closed and door ajar false"
  LATCH-->>BCM: "DoorStatus LOCKED within 300 ms"
  BCM->>WIN: "WinCmd close with E2E Profile 1"
  WIN->>HW: "Dual-inverted enable and PWM drive"
  HW-->>WIN: "Current and Hall edge rate"
  HW-->>WIN: "Obstacle current spike in 4 to 200 mm"
  WIN->>HW: "H-bridge cut-off and reversal within FHTI"
  WIN->>DEM: "Dem_SetEventStatus pinch reversal with snapshot"
  SRS->>LATCH: "CrashUnlockReq independent E2E top priority"
  LATCH->>HW: "Unlock latch and inhibit closing motion"
  DEM->>DIAG: "UDS 0x3C segmented request via NAD"
  DIAG-->>DEM: "UDS 0x3D response with DTC snapshot"
```

Traces: `REQ-DCMFR-FN-001`, `REQ-DCMFR-FN-003`, `REQ-DCMFR-DI-002`, `REQ-DCMFR-DI-003`.

---

## 5. Per-SWC Design (3 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|
| `SWC-DCMFR-LATCH` | `SWC-BD-DCM-LATCH` + `SWC-BD-DCM-MIR` | QM / ASIL-B crash unlock | Latch/lock actuation, ajar veto, crash unlock, mirror fold and heat supervision |
| `SWC-DCMFR-WIN` | `SWC-BD-DCM-WIN` | ASIL-B *(HARA candidate ASIL A)* | Window H-bridge drive, Hall normalisation, dual-channel anti-pinch and reversal |
| `SWC-DCMFR-DIAG` | `SWC-BD-DCM-DIAG` | QM / security-critical | CAN FD ↔ LIN gateway, hierarchical UDSonLIN, NVM coding, Dem reporting |

### 5.1 `SWC-DCMFR-LATCH` — Latch, Lock, Crash Unlock and Mirror Supervision

**Responsibility.** Convert validated lock, unlock, crash-unlock and mirror commands into bounded actuator drives with dual-inverted enables, sample latch switches with 20 ms debounce *(illustrative)*, and report `LOCKED` / `UNLOCKED` / `AJAR` / `AJAR_UNKNOWN` over RTE [Ref 3].

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  CMD["CAN FD DDM_LockCmd and MirrorFoldCmd"] --> SEC["SecOC and E2EXf check"]
  CRASH["CAN FD CrashUnlockReq"] --> E2E["Independent E2E monitor"]
  SEC --> ARB["Latch and mirror arbiter"]
  E2E --> ARB
  SW["Latch primary secondary and handle switches"] --> DEB["20 ms debounce and plausibility"]
  DEB --> ARB
  ARB --> DRV["Dual-inverted enable and H-bridge drive"]
  DRV --> ACT["Lock actuator and mirror fold heater"]
  ACT --> CUR["Current sense and thermal feedback"]
  CUR --> ARB
  ARB --> STAT["DoorStatus and MirrorStatus to RTE"]
```

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms latch runnable entry"] --> CRASHOK["Independent E2E CrashUnlockReq valid"]
  CRASHOK -->|"Yes"| UNLOCK["Bypass comfort auth, unlock latch, inhibit close"]
  CRASHOK -->|"No"| SECOK["SecOC MAC and E2EXf OK"]
  SECOK -->|"No"| SAFE["Hold last safe latch state, Dem security event"]
  SECOK -->|"Yes"| AJAR["Latch AJAR or AJAR_UNKNOWN"]
  AJAR -->|"Yes"| VETO["VETO_AJAR, suppress lock, report status"]
  AJAR -->|"No"| CUT["Actuator current above cut-off"]
  CUT -->|"Yes"| STOP["De-energise actuator, Dem stall DTC"]
  CUT -->|"No"| DRIVE["Bounded 350 ms drive and end-stop check"]
  DRIVE --> CONF["Confirm latch state and publish DoorStatus"]
```

#### 5.1.3 Interaction sequence (ajar veto and crash unlock)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "ECU-CH-SRS" as SRS
  participant "SWC-DCMFR-LATCH" as LATCH
  participant "Latch and mirror hardware" as HW
  participant "Dem" as DEM
  BCM->>LATCH: "DDM_LockCmd with SecOC freshness"
  LATCH->>HW: "Sample primary and secondary latch switches"
  HW-->>LATCH: "Primary open secondary closed"
  LATCH-->>BCM: "DoorStatus VETO_AJAR lock suppressed"
  SRS->>LATCH: "CrashUnlockReq independent E2E"
  LATCH->>HW: "Bounded unlock drive and mirror fold inhibit"
  HW-->>LATCH: "Full latch released and unlock confirmed"
  LATCH->>DEM: "Dem_SetEventStatus crash unlock activated"
  LATCH-->>BCM: "DoorStatus UNLOCKED"
```

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "LOCKED" as LOCKED
  state "UNLOCKED" as UNLOCKED
  state "LOCK_DRIVE" as LOCK_DRIVE
  state "UNLOCK_DRIVE" as UNLOCK_DRIVE
  state "VETO_AJAR" as VETO_AJAR
  state "SAFE_FAULT" as SAFE_FAULT
  [*] --> UNLOCKED
  UNLOCKED --> LOCK_DRIVE: "Authenticated lock and no ajar veto"
  LOCK_DRIVE --> LOCKED: "Full latch confirmed"
  LOCK_DRIVE --> SAFE_FAULT: "Overcurrent or 350 ms timeout"
  LOCKED --> UNLOCK_DRIVE: "Authenticated unlock or CrashUnlockReq"
  UNLOCK_DRIVE --> UNLOCKED: "Latch released"
  LOCKED --> VETO_AJAR: "Primary latch opens"
  VETO_AJAR --> LOCK_DRIVE: "Latch closed and new lock request"
  LOCKED --> UNLOCKED: "CrashUnlockReq top priority"
  SAFE_FAULT --> UNLOCKED: "Fault cleared and 0x14 or ignition cycle"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: `DDM_LockCmd`, `CrashUnlockReq`, `MirrorFoldCmd`, `MirrorHeatCmd`, latch/handle switches, current/temperature. Outputs: `DoorStatus`, `MirrorStatus`, Dem events. Scheduling: 10 ms cyclic, 5 ms crash-unlock override task *(illustrative)*. Calibration: 20 ms debounce, 350 ms actuation cap, mirror thermal foldback *(illustrative)*. Failure modes: latch switch contradiction `B2210-01` *(illustrative)*, actuator stall `B2210-02`, mirror fold obstruction `B2220-01`, E2E/SecOC reject `U0100` *(illustrative)* -> hold last safe latch state, no unintended motion.

### 5.2 `SWC-DCMFR-WIN` — Window Drive, Hall Normalisation and Anti-Pinch

**Responsibility.** Execute passenger window manual, one-touch and global-close commands in a 5 ms safety task with dual-channel current + Hall/pinch plausibility, hardware comparator cut-off and regulatory reversal [Ref 9, Ref 10, Ref 11, Ref 12, Ref 13].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  WINCMD["CAN FD WinCmd and local switch"] --> E2E["E2EXf and command validity"]
  E2E --> EST["Pinch estimator and position model"]
  HALL["Hall edges and end-stop"] --> PL["Current and Hall plausibility"]
  CUR["Motor current shunt"] --> PL
  PL --> EST
  HWCOMP["Independent current comparator"] --> CUT["Hardware H-bridge cut-off"]
  EST --> HB["Dual-inverted H-bridge drive"]
  CUT --> HB
  HB --> MOT["Window motor"]
  EST --> REV["Reversal timer and travel monitor"]
  REV --> HB
  EST --> DEM["Dem pinch and Hall fault events"]
```

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms safety task entry"] --> NORM["Hall normalisation and NVM CRC valid"]
  NORM -->|"No"| SAFE["Inhibit one-touch and global close, keep local anti-pinch"]
  NORM -->|"Yes"| VOLT["Supply within valid sensing window"]
  VOLT -->|"No"| PARK["Park motor off, Dem supply DTC"]
  VOLT -->|"Yes"| BUMP["Road bump vs pinch discrimination"]
  BUMP -->|"Pinch current above threshold"| CUT["Hardware cut-off and reverse within FHTI"]
  BUMP -->|"Hall or current implausible"| SAFE
  BUMP -->|"Normal"| THERM["Motor I2t thermal budget OK"]
  THERM -->|"No"| INHIBIT["Inhibit drive until cool-down, Dem thermal DTC"]
  THERM -->|"Yes"| DRIVE["Drive H-bridge with end-stop monitor"]
  CUT --> TRAVEL["Reopen >= market reversal travel"]
```

#### 5.2.3 Interaction sequence (anti-pinch obstacle and normalisation)

```mermaid
sequenceDiagram
  participant "ECU-BD-BCM" as BCM
  participant "SWC-DCMFR-WIN" as WIN
  participant "Current Hall and comparator" as HW
  participant "Dem and Tester" as DEM
  BCM->>WIN: "WinCmd one-touch close with E2E counter"
  WIN->>HW: "Dual-inverted enable and H-bridge close"
  HW-->>WIN: "Hall position and motor current every 5 ms"
  HW-->>HW: "Independent comparator detects pinch current"
  HW->>WIN: "Hardware cut-off request"
  WIN->>HW: "Reverse drive for market travel >= 50 mm or >= 125 mm"
  HW-->>WIN: "Reversal position confirmed"
  WIN->>DEM: "Dem_SetEventStatus pinch reversal with voltage and current snapshot"
  DEM->>WIN: "UDS 0x31 normalisation routine on authorised tester"
  WIN-->>BCM: "WinPos and PinchEvent status"
```

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "WIN_IDLE" as WIN_IDLE
  state "MANUAL_MOVE" as MANUAL_MOVE
  state "AUTO_CLOSE" as AUTO_CLOSE
  state "PINCH_REVERSE" as PINCH_REVERSE
  state "THERMAL_INHIBIT" as THERMAL_INHIBIT
  state "UNNORMALISED" as UNNORMALISED
  [*] --> UNNORMALISED
  UNNORMALISED --> WIN_IDLE: "Hall end-stops learned with 0x31"
  WIN_IDLE --> MANUAL_MOVE: "Local or remote manual request"
  WIN_IDLE --> AUTO_CLOSE: "One-touch or global close and no fault"
  AUTO_CLOSE --> PINCH_REVERSE: "Current Hall pinch threshold"
  MANUAL_MOVE --> PINCH_REVERSE: "Current Hall pinch threshold"
  PINCH_REVERSE --> WIN_IDLE: "Market reversal travel reached"
  AUTO_CLOSE --> THERMAL_INHIBIT: "I2t or H-bridge thermal limit"
  THERMAL_INHIBIT --> WIN_IDLE: "Cool-down complete"
  AUTO_CLOSE --> UNNORMALISED: "Hall position invalid or NVM CRC fail"
```

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: `WinCmd`, local switch, Hall pulses, current shunt, supply voltage, NVM normalisation. Outputs: `WinPos`, `PinchEvent`, Dem events. Scheduling: 5 ms safety task, WCET <= 30 % *(illustrative)*. Calibration: pinch current threshold and temperature/bump compensation, 9–16 V / −30 °C to +80 °C per QC/T 1210-2024 [Ref 13], reversal travel by market coding [Ref 9, Ref 10, Ref 11]. Failure modes: Hall stuck/no edges, motor open/short, overcurrent, thermal shutdown, LIN timeout, supply below 9 V *(illustrative)* -> park motor off, inhibit auto-up/global close, retain local anti-pinch, DTC `B2210-11`/`U0140` *(illustrative)*.

### 5.3 `SWC-DCMFR-DIAG` — CAN FD ↔ LIN Gateway and UDSonLIN Diagnostics

**Responsibility.** Route CAN FD signals and UDS requests to/from `ZCU-FR` and right-side LIN leaf NADs, supervise LIN schedule starvation, keep signed NVM coding/calibration, and gate protected writes behind `0x27` SecurityAccess or `0x29` Authentication [Ref 4, Ref 5, Ref 6].

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  CAN["CAN FD I-PDU and DoIP UDS"] --> PDUR["PduR and Dcm"]
  PDUR --> GATE["0x27 and 0x29 security gate"]
  GATE --> ROUTE["NAD and schedule router"]
  ROUTE --> LINIF["LinIf and LinTp 0x3C 0x3D"]
  LINIF --> LEAF["Right-side leaf LIN responders"]
  LEAF --> LINIF
  LINIF --> WDG["Schedule starvation supervisor"]
  WDG --> DEM["Dem and ECU-SY-SEC events"]
  NVM["NVM coding calibration and NAD table"] --> CRC["CRC and anti-rollback check"]
  CRC --> ROUTE
```

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms gateway runnable entry"] --> AUTH["Protected service authenticated"]
  AUTH -->|"No"| DENY["Negative response 0x33, log security event"]
  AUTH -->|"Yes"| CRC["NVM coding and NAD table CRC valid"]
  CRC -->|"No"| SAFE["Safe coding, deny writes, Dem NVM DTC"]
  CRC -->|"Yes"| SEG["UDSonLIN segmentation fits 0x3C 0x3D"]
  SEG -->|"No"| SPLIT["Split into consecutive frames with classic checksum"]
  SEG -->|"Yes"| STARVE["LIN schedule starvation detected"]
  STARVE -->|"Yes"| LIMP["LIMP_GW, hold last confirmed latch and window state"]
  STARVE -->|"No"| ROUTE["Route frame and update Dem node status"]
```

#### 5.3.3 Interaction sequence (hierarchical UDSonLIN diagnostic write)

```mermaid
sequenceDiagram
  participant "Tester via DoIP" as TST
  participant "ECU-SY-DCM and ZCU-FR" as ZCU
  participant "SWC-DCMFR-DIAG" as DIAG
  participant "Right-side leaf NAD" as LEAF
  participant "Dem" as DEM
  TST->>ZCU: "DoIP routing activation and UDS 0x10 extended"
  TST->>DIAG: "UDS 0x27 SecurityAccess or 0x29 Authentication"
  DIAG-->>TST: "Seed or authentication challenge"
  TST->>DIAG: "Key or certificate proof"
  DIAG->>LEAF: "UDSonLIN 0x3C segmented request via NAD"
  LEAF-->>DIAG: "UDS 0x3D response with classic checksum"
  DIAG->>DEM: "Dem_SetEventStatus UDSonLIN result"
  DIAG-->>TST: "Positive response or negative 0x33 on auth failure"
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

**Inputs, outputs, scheduling, calibration and failure modes.** Inputs: CAN FD I-PDUs, DoIP/UDS frames, LIN frames, NVM coding, authentication proofs. Outputs: LIN signal/diagnostic frames, `DoorStatus`, Dem/security events. Scheduling: 10 ms cyclic + event-driven diagnostic task *(illustrative)*. Calibration: NAD table, LDF schedule slots, P2 50 ms / P2* 5000 ms / S3 5000 ms *(illustrative)*. Failure modes: schedule starvation, NAD collision, checksum error, authentication bypass attempt, NVM CRC failure -> `LIMP_GW`, deny writes, hold last confirmed latch/window state, `B2210-07` / `U0140` *(illustrative)*.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Pinch threshold breach during close | Dual-channel current + Hall plausibility and independent hardware comparator | H-bridge cut-off and reversal within FHTI | `B2210-11` | `0x19`, `0x31` anti-pinch learn | `REQ-DCMFR-FN-001`, `REQ-DCMFR-SF-002` |
| Hall stuck, no edges or implausible speed | Edge-rate monitor vs current and power | Park motor off, inhibit auto-up and global close | `B2210-12` | `0x19`, `0x22`, `0x31` normalisation | `REQ-BODY-WIN-007`, `REQ-DCMFR-SF-003` |
| Latch primary/secondary contradiction | 20 ms debounce and state plausibility | Report `AJAR_UNKNOWN`, veto lock | `B2210-01` | `0x19`, `0x22` | `REQ-DCMFR-FN-002` |
| Lock actuator stall or overcurrent | Bounded 350 ms timer and current cut-off | De-energise actuator, keep manual latch access | `B2210-02` | `0x19`, `0x14` | `REQ-BODY-DOOR-009` |
| Supply below valid sensing window | ADC supply monitor and LV 124 profile | Inhibit auto-up, park motor, set supply DTC | `B2210-05` | `0x19`, `0x22` | `REQ-BODY-WIN-010` |
| E2E/SecOC replay or MAC mismatch | PduR/CSM freshness and RTE E2EXf status | Reject PDU, hold last safe state, log event | `U0100` | `0x19`, `0x27` gate | `REQ-DCMFR-SE-001` |
| LIN starvation or NAD collision | Commander schedule watchdog | `LIMP_GW`, hold last confirmed door state | `B2210-07`, `U0140` | UDSonLIN `0x3C`/`0x3D`, `0x19` | `REQ-DCMFR-DI-002` |
| NVM coding or calibration CRC invalid | Double-buffer CRC and anti-rollback counter | Safe coding, inhibit auto-up and writes | `B2210-05` | `0x31` restore calibration | `REQ-DCMFR-CF-001` |

---

## Reality Cross-Check

- **Door DCUs persist as metal or I/O-island edge nodes.** Public Tier-1 and silicon literature shows 2-DCU / 4-DCU and front-drives-rear topologies with 32-bit MCUs, LIN/CAN and integrated door-zone ICs; smart window-lift edge nodes can carry their own local MCU [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1, G-02 [Ref 15, Ref 16]. Therefore `ECU-BD-DCM-FR` is a logical function allocated to `ZCU-FR` plus a front-right edge I/O island, not a pure ZCU software partition, and `ZCU-FR` is not necessarily the sole LIN master to every leaf NAD (G-10).
- **Anti-pinch regulation is performance-based, not an ASIL assignment.** UN R21 para 5.8.3.1 / GB 11552 para 4.8.3.1 require reversal before 100 N in the 4–200 mm zone with >= 50 mm more open; FMVSS 118 S5.1/S5.2 requires reversal before 100 N or rod contact and opening to initial position, >= 125 mm more open, or 200 mm rod clearance; QC/T 1210-2024 adds 9–16 V, −30 °C to +80 °C and road-bump discrimination [Ref 9, Ref 10, Ref 11, Ref 13]. Published power-window HARA literature rates "avoid unintended closing" at ASIL A [Ref 12], so the catalogue ASIL-B on `ECU-BD-DCM-FR` is *(illustrative)* and must be confirmed by OEM HARA (G-03).
- **µA quiescent budget vs 01c mA allocation.** TI low-Iq guidance and several OEMs target < 100 uA per 12 V ECU [Ref 14], while LV 124 E-19 states <= 0.1 mA averaged over 12 h at `T <= 40 °C` for wake-capable Terminal 30 supply [Ref 18]. The 01c < 1–2 mA per-module assumption cannot be treated as compliant without an OEM closed-circuit exemption; verify with E-19 after 2 h soak and with periodic wake polling enabled (G-01).
- **AUTOSAR mechanism precision.** E2EXf is invoked by the RTE and treats the communication stack as a QM black channel, so the receiving SWC must evaluate the check return code [Ref 2]; SecOC integrates at PduR with CSM and an external Freshness Manager [Ref 3]; `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 4]; `0x3C`/`0x3D` diagnostic frames always use classic checksum [Ref 5].
- **ISO 21448:2022 SOTIF for bump-vs-pinch inference.** Unintended closing or missed reversal caused by road-bump misclassification, temperature/ageing drift or pinch-strip blind spots is an intended-functionality hazard without an E/E fault; complement ISO 26262 with ISO 21448:2022 trigger-condition and scenario-based verification ([ISO 21448:2022](https://www.iso.org/standard/77490.html), accessed 2026-12-26), while UN R21 / FMVSS 118 / GB 11552 / QC/T 1210-2024 force and reversal limits remain performance acceptance criteria, not ASIL assignments.
- **Open calibration ledger.** Confirm OEM HARA ASIL A vs B and FHTI from 100 N / 4–200 mm bench traces; current/Hall/pinch thresholds with temperature and ageing compensation; bump-vs-pinch discrimination over −30 °C to +80 °C; reversal travel by market; eFuse trip curves and LV 124 E-22 output class; E-19 exemption vs µA budget; LDF slots, NAD assignments and front-drives-rear commander ownership; `0x27`/`0x29` key provisioning and SecOC freshness sync; production DID/RID/DTC numbers; 24 V code E qualification; rail voltage validity threshold for anti-pinch.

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
9. UNECE. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A42008X0716%2801%29) and [GB 11552-2009 interior fittings and anti-pinch](https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf) (accessed 2026-12-26).
10. UNECE / eCFR. [49 CFR 571.118 — FMVSS No. 118 power-operated window, partition and roof panel systems](https://www.law.cornell.edu/cfr/text/49/571.118) (accessed 2026-12-26).
11. ISO. [ISO 26262 road vehicles — functional safety series](https://www.iso.org/publication/PUB200262.html) and [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) (accessed 2026-12-26).
12. IJSART. [Power window ISO 26262 safety case study (ASIL A unintended closing)](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf); Microchip. [AVR480 anti-pinch system for electrical window application note](https://ww1.microchip.com/downloads/en/Appnotes/doc7559.pdf) (accessed 2026-12-26).
13. QC/T 1210-2024. [Anti-pinch system for automobile, paras 4.1–4.2](https://www.chinesestandard.net/PDF.aspx/QCT1210-2024) (accessed 2026-12-26).
14. TI. [Low quiescent-current automotive design note SSZT115 (<100 uA per 12 V ECU target)](https://www.ti.com/lit/ta/sszt115/sszt115.pdf) and [SNVA780](https://www.ti.com/lit/an/snva780/snva780.pdf) (accessed 2026-12-26).
15. Aumovio. [Door control units product architecture (2-DCU / 4-DCU)](http://www.aumovio.com/en/solutions/vehicle-e-e-architectures/body-and-actuator-control/control-units-for-passenger-cars/door-control-units.html); TI. [Automotive Door Electronics Architectures SBA A761A](https://www.ti.com/lit/ab/sbaa761a/sbaa761a.pdf) (accessed 2026-12-26).
16. STMicroelectronics. [Automotive solutions for body and convenience (door-zone ICs)](https://www.st.com/resource/en/brochure/st12623_brautobc0818_ep_web.pdf) (accessed 2026-12-26).
17. UNECE / ISO/SAE. [UN R155 [2025/5] and UN R156 01 series](https://eur-lex.europa.eu/eli/reg/2025/5/oj/eng); [ISO/SAE 21434:2021](https://www.iso.org/standard/70918.html) (accessed 2026-12-26).
18. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I: Electrical requirements and tests (12 V), E-17 / E-19 / E-22](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).

