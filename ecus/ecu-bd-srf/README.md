# ECU-BD-SRF ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-srf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-srf.md).

# ECU-BD-SRF — Sunroof Control Unit: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-SRF` · **Canonical name:** Sunroof Control Unit · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `USER-25`, hosted in `ZCU-FL`, `S32K3` SoC class, `LIN, CAN FD`, ASIL-B *(illustrative pending OEM HARA)*, placement `ZCU` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md).

**Evidence convention.** Normative anti-pinch limits (100 N, 4–200 mm, rod stiffness, reversal travel) are tied to cited URLs in [References](#references) (all accessed 2026-12-26). ASIL-B is the catalogue allocation pending OEM HARA; published power-window HARA literature indicates ASIL A for "avoid unintended closing" (G-03), so this dossier's ASIL-B is explicitly *(illustrative)*. DTC hex codes, NADs, FHTI, debounce and motor currents are *(illustrative)* / *(assumption)*.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-SRF` is a **logical ECU function** hosted in `ZCU-FL` with a local safety-relevant I/O island (G2 + G1) controlling sunroof tilt and slide through an H-bridge motor stage and local Hall/pinch-strip sensing [D4 domain derivation](../domains/04-body-comfort-lighting.md) §6. It must reverse before pinch force exceeds **100 N** within the **4–200 mm** opening at the sliding roof leading edge or tilting roof trailing edge (UN R21 para 5.8.3.1.1 / GB 11552 para 4.8.3.1) and before 100 N / contact on a 4–200 mm semi-rigid rod (FMVSS No. 118 S5) [Ref 8, Ref 9, Ref 10, Ref 11].

1. **Boot and state reconstruction.** HSM-verified A/B image boots AUTOSAR CP R24-11 / R26-11; `SWC-SRF-POS-DIAG` reconstructs learned closed position, Hall end-stops and pinch thresholds from CRC-checked double-buffered NVM. Invalid NVM disables automatic one-touch close and allows manual close only with full current-based anti-pinch supervision *(assumption)*.
2. **Command authority.** `RoofCmd` arrives over CAN FD from `ZCU-FL` / `HPC-CENTRAL` with AUTOSAR SecOC MAC + freshness and E2EXf CRC/counter/Data-ID; local roof switch is acquired through LIN/CAN FD switch matrix [Ref 3, Ref 4]. SecOC/E2E failure rejects the command and holds motor off.
3. **Dual-channel pinch detection.** `SWC-SRF-PINCH` fuses motor current signature and Hall velocity/position (and optional pinch-strip resistance where fitted) to discriminate a genuine obstruction from road bumps, required by QC/T 1210-2024 para 4.1.1 [Ref 12]. Either channel exceeding its calibrated threshold triggers immediate reversal within the local FHTI *(assumption <= 100 ms detection-to-command, <= 20 ms H-bridge cut-off)*.
4. **Independent hardware cut-off.** eFuse overcurrent comparator and SBC independent watchdog connect to the H-bridge enable through hardware logic so that a stalled or shorted motor is cut off without MCU software [Ref 12, Ref 13, G-09].
5. **Reversal travel compliance.** After reversal the roof reaches at least one UN R21 / GB 11552 compliant position: 200 mm rod clearance, initial position before closing, or >= 50 mm more open; for FMVSS No. 118 the alternatives are initial position, >= 125 mm more open, or 200 mm rod clearance [Ref 8, Ref 9, Ref 10, Ref 11]. Market coding selects the applicable acceptance predicate without forking safety mechanism source code.
6. **Crash and power-mode dominance.** An E2E-valid `CrashUnlockReq` or `CrashInhibitClose` from `ECU-CH-SRS` / `ECU-BD-BCM` inhibits all closing motion and commands safe open/stop [D4 domain](../domains/04-body-comfort-lighting.md) `REQ-BD-FN-004`.
7. **Parked-current and shedding.** Sleep blocks target <100 µA per 12 V ECU *(sourced OEM target)*; cold-crank `ShedCommand` inhibits sunroof motion while retaining pinch supervision and crash-inhibit path [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01, `REQ-BD-EN-004`.
8. **Diagnostics and calibration.** UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` with `0x27` SecurityAccess or `0x29` Authentication gating pinch-learn routines; snapshots include battery voltage, temperature, motor current, Hall position and reversal count [Ref 5, Ref 6].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-SRF` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional local safety island.** Reversal detection and H-bridge cut-off stay inside the `ZCU-FL` I/O island with local FHTI <= 100 ms *(assumption)* and hardware cut-off <= 20 ms, never routed through `HPC-CENTRAL` or Ethernet [D4 domain](../domains/04-body-comfort-lighting.md) `REQ-BD-PT-001`, `REQ-BD-SF-004`. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** `ZCU-FL` hosts the sunroof control partition, CAN FD zone access, LIN switch acquisition and H-bridge/eFuse motor power stage; physical roof mechanism may remain a smart edge node with local pinch loop (G-02) [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-02. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Comfort scheduling, remote close and OTA campaign orchestration remain on `HPC-CENTRAL`; sunroof executes authenticated commands and enforces local reversal autonomously. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** Roof posture and comfort state may be mirrored on a peer ZCU, but the motor H-bridge cannot be host-swapped at runtime without duplicated power stages (G-11) [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-11. |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** A legacy sunroof module with local anti-pinch may persist during phased migration; no new pinch safety function is introduced under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-FL` control and I/O partition, with local H-bridge/eFuse stage or LIN/CAN FD link to a persistent smart roof edge node per variant (G-02). |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair, fast ADC and SBC watchdog *(assumption)*. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 1]: Application SWCs → RTE → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `SecOC`, `E2EXf`, `Dcm`) and System Services (`Dem`, `NvM`, `WdgM`, `FiM`) → MCAL (`Mcu`, `Fls`, `Can`, `Lin`, `Adc`, `Dio`, `Pwm`, `Gpt`) [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5]. |
| **Networks** | CAN FD zone bus (ISO 11898-1/-2, little-endian unless contract states otherwise), LIN 2.2A / ISO 17987 switch and pinch-strip responder channel at 1–20 kbit/s (19.2 kbit/s typical), 1–8 data bytes with PID parity and enhanced checksum; UDSonLIN `0x3C`/`0x3D` classic checksum [Ref 6, Ref 7]; 1000BASE-T1 SOME/IP comfort commands and DoIP diagnostics *(assumption)*. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle electrical architecture [Ref 13]. Anti-pinch functional operating range 9–16 V and −30 °C to 80 °C per QC/T 1210-2024 para 4.1.1 [Ref 12]. |
| **Supply envelope (24 V option)** | `VAR-CVAN-001` 24 V architecture uses ISO 16750-2:2023 code E 10–32 V and 36 V / 60 min [Ref 13]; QC/T 1210-2024 9–16 V range does not apply directly to 24 V hardware. |
| **Quiescent / output current** | <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V, with wake duty allocated separately *(assumption)* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01; LV 124 E-19 closed-circuit criterion after 2 h soak [Ref 14]. LV 124 E-22 requires outputs to withstand 3× nominal for 30 min at `Tmax` where applicable; motor nominal current and stall trip are *(illustrative)* pending wire/I2t validation [G-09]. |
| **Thermal / EMC** | H-bridge derate at 110 °C and cut-back at 125 °C *(illustrative)*; ISO 16750-2 excludes EMC [Ref 13]; emissions/immunity qualified under CISPR 25, ISO 11452 and UN R10. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for anti-pinch; published HARA indicates ASIL A for window unintended closing so OEM HARA is required (G-03); SecOC/E2E on roof commands and `0x27`/`0x29` gate on pinch calibration *(assumption)* [Ref 3, Ref 4, Ref 5]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-SRF` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Tilt-only or small slide roof, single Hall channel plus motor current sensing | `SWC-SRF-PINCH` uses dual current/Hall plausibility; pinch-strip channel disabled by coding gate |
| `VAR-PSUV-001` (premium SUV) | Large panoramic slide/tilt roof, pinch-strip plus dual Hall, express close and rain-close | Full `0x31` pinch-learn routine; UN R21 + FMVSS 118 market predicates selectable |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, simplified or absent sunroof | Configuration gate disables roof outputs; if fitted, uses 24 V eFuse trip curve and ISO 16750-2 code E qualification |

### 1.5 Diagram — logical and physical sunroof topology

```mermaid
flowchart TD
  HMI["Roof switch and HPC comfort command"] -->|"CAN FD with SecOC and E2E"| GW["ZCU-FL gateway"]
  SRS["ECU-CH-SRS and ECU-BD-BCM crash inhibit"] -->|"CAN FD independent E2E"| DRV["SWC-SRF-DRIVE"]
  GW --> PINCH["SWC-SRF-PINCH"]
  GW --> POS["SWC-SRF-POS-DIAG"]
  PINCH -->|"Reversal and cut-off command"| DRV
  POS -->|"Hall position and end-stop learn"| DRV
  DRV --> HB["H-bridge motor driver and eFuse"]
  SENS["Motor current, Hall and pinch strip"] --> PINCH
  SENS --> POS
  HB --> MOTOR["Sunroof tilt and slide motor"]
  PINCH --> DEM["Dem and Dcm"]
  POS --> DEM
  WDG["SBC independent watchdog"] --> HB
  DEM --> TEST["Authorised tester via DoIP or UDSonLIN"]
```

Traces: `REQ-SRF-FN-001`..`003`, `REQ-BD-FN-002`, `REQ-BD-SF-002`.

### 1.6 Diagram — reversal power and signal path with hardware cut-off

```mermaid
flowchart LR
  subgraph CTRL["ASIL-B control path"]
    CMD["Authenticated RoofCmd"] --> CHK["E2EXf and SecOC check"]
    CHK --> ARB["Close enable arbiter"]
    ARB --> PINCH["Current and Hall pinch detector"]
    PINCH --> REV["Reversal command within FHTI"]
  end
  subgraph HW["Independent hardware safety path"]
    CMP["eFuse overcurrent comparator"] --> CUT["Hardware H-bridge cut-off"]
    WDG["SBC watchdog"] --> CUT
  end
  REV --> HB["H-bridge"]
  CUT --> HB
  HB --> M["Roof motor"]
  M --> ADC["Current and Hall feedback"]
  ADC --> PINCH
  ADC --> CMP
  REV --> DEM["Dem event and snapshot"]
```

Traces: `REQ-SRF-SF-001`..`003`, `REQ-BD-SF-004`, `REQ-BD-PT-001`; dual-channel detection per [Ref 8, Ref 9, Ref 10, Ref 12].

---

## 2. Use-Case Catalogue (6 `UC-SRF-*`)

All ASIL tags, FHTI budgets and current thresholds are *(illustrative)* / *(assumption)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-SRF-01` | Express close with automatic anti-pinch reversal | Authenticated one-touch close; 4–200 mm opening zone | `SWC-SRF-PINCH`, `SWC-SRF-DRIVE` | ASIL-B / ASIL-A pending HARA (G-03) | Reverse before pinch force >100 N and reopen to compliant position (UN R21 / GB 11552 / FMVSS 118) | `UC-BD-02`, `REQ-BD-FN-002`, [Ref 8, Ref 10, Ref 11] |
| `UC-SRF-02` | Road-bump vs pinch discrimination | Vehicle on rough road while closing; QC/T 1210-2024 −30 °C to 80 °C, 9–16 V | `SWC-SRF-PINCH` | ASIL-B *(illustrative)* | Suppress nuisance reversal on chassis bump, reverse on genuine obstruction | `REQ-BD-FN-002`, [Ref 12] |
| `UC-SRF-03` | Tilt and slide end-stop position learning | Authorised EOL/service tester; `0x27`/`0x29` + `0x31` | `SWC-SRF-POS-DIAG` | ASIL-B *(illustrative)* | Hall end-stops learned, checksummed in NVM; invalid learn falls back to conservative current-only pinch | `REQ-BD-DI-004`, `REQ-BD-CF-004` |
| `UC-SRF-04` | Motor stall, short circuit and thermal cut-off | H-bridge overcurrent, stalled rotor or junction rise | `SWC-SRF-DRIVE` | ASIL-B *(illustrative)* | Hardware comparator cut-off <=20 ms *(assumption)*, Dem snapshot, comfort close inhibited | `REQ-BD-SF-004`, `REQ-BD-EN-003`, `B2211` |
| `UC-SRF-05` | Crash inhibit and cold-crank shed | E2E-valid `CrashUnlockReq` or `ShedCommand` | `SWC-SRF-DRIVE`, `SWC-SRF-PINCH` | ASIL-B *(illustrative)* | All closing motion inhibited; open/stop safe state; retained crash-inhibit path | `UC-BD-10`, `UC-BD-11`, `REQ-BD-FN-004`, `REQ-BD-EN-004` |
| `UC-SRF-06` | Diagnostics, calibration and signed update | Authorised tester via DoIP/CAN FD or UDSonLIN | `SWC-SRF-POS-DIAG`, all SWCs | QM / ASIL-B / security P1 | `0x22`/`0x2E`/`0x31`/`0x19`/`0x14`; UN R156 A/B rollback preserves learned end-stops and pinch thresholds | `UC-BD-12`, `REQ-BD-DI-001`..`004`, `REQ-BD-SE-003` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-SRF-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*` and `REQ-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SRF-FN-001` | SYS.1 | During automatic closing in the 4–200 mm opening zone at the sliding roof leading edge or tilting roof trailing edge, the sunroof shall stop and reverse before pinch force exceeds 100 N and reopen to at least one compliant position (200 mm rod clearance, initial position, or >=50 mm more open for UN R21 / GB 11552; initial position, >=125 mm more open, or 200 mm rod clearance for FMVSS 118) *[normative]*. | Prevent crushing/entrapment injury. | ASIL-B *(illustrative; G-03 ASIL A candidate)* / P0 | `REQ-BD-FN-002`, `REQ-BODY-SYS-027`, UN R21 5.8.3.1 [Ref 8], GB 11552 4.8.3.1 [Ref 10], FMVSS 118 S5 [Ref 11] | Test-rod force bench per market + HIL reversal | `UC-SRF-01` |
| `REQ-SRF-FN-002` | SWE.1 | The detector shall discriminate chassis bumps and road vibration from genuine pinch events across 9–16 V and −30 °C to 80 °C *[normative test envelope]* and shall reverse on either current-signature or Hall/pinch-strip plausibility breach. | Avoid nuisance reversal while preserving single-channel fault coverage. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-002`, QC/T 1210-2024 4.1.1–4.2.2 [Ref 12] | Road-bump rig + thermal/voltage sweep + sensor fault injection | `UC-SRF-02`, `UC-SRF-01` |
| `REQ-SRF-FN-003` | SWE.1 | On an E2E-valid crash inhibit or `ShedCommand`, the ECU shall inhibit all closing motion, hold or open to a safe position and suppress one-touch close until explicit reset. | Post-crash escape and crank load protection. | ASIL-B *(illustrative)* / P0 | `REQ-BD-FN-004`, `REQ-BD-EN-004` | Crash and crank-profile HIL | `UC-SRF-05` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SRF-PT-001` | SYS.2 | Pinch detection-to-reversal command FHTI shall be <=100 ms and independent H-bridge hardware cut-off <=20 ms *(assumption)*, with the entire loop inside the `ZCU-FL` I/O island and never dependent on `HPC-CENTRAL` or Ethernet. | Bound mechanical force growth before 100 N under worst-case motor torque. | ASIL-B *(illustrative)* / P0 | `REQ-BD-PT-001`, `REQ-BD-SF-002`, UN R21 5.8.3.1.1 [Ref 8] | High-speed current/position trace and HIL latency injection | `UC-SRF-01` |
| `REQ-SRF-PT-002` | SWE.2 | `SWC-SRF-PINCH` shall run in a 2 ms cyclic task, `SWC-SRF-DRIVE` in a 5 ms task and `SWC-SRF-POS-DIAG` in a 20 ms task with WCET <=30 % of each period *(illustrative)*; LIN 2.2A responder frames run at 19.2 kbit/s typical within 1–20 kbit/s [Ref 6, Ref 7]. | Deterministic isolation of the safety pinch loop. | ASIL-B *(illustrative)* / P0 | `REQ-BD-PT-003`, `REQ-BD-SF-003` | WCET measurement on target and LIN schedule audit | `UC-SRF-02` |
| `REQ-SRF-PT-003` | NFR | Sunroof-attributable parked current shall target <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V with wake duty budgeted separately *(assumption)*; verify with LV 124 E-19 after 2 h soak [Ref 14, D4 web-evidence G-01](../web-evidence/04-body-comfort-lighting.md). | Replace superseded mA-class parked-current targets. | QM / P2 | `REQ-BD-PT-004`, `REQ-BD-EN-002`, G-01 | E-19 closed-circuit bench measurement over 2 h soak | `UC-SRF-05`, `UC-SRF-06` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SRF-SF-001` | SYS.1 | Safety Goal: prevent body-motion pinch/trap injury during sunroof closing under single-point faults; ASIL-B is the catalogue allocation pending OEM HARA, noting published window HARA literature at ASIL A (G-03) [Ref 15, Ref 16]. | Concept-phase safety goal from severity, exposure and controllability. | ASIL-B *(illustrative; HARA pending)* / P0 | `REQ-BD-SF-001`, `REQ-BODY-SYS-027`, `HAZ-BD-001` | HARA, FTA, FMEDA sign-off | `UC-SRF-01` |
| `REQ-SRF-SF-002` | SYS.2 | TSR: dual-channel plausibility of motor current and Hall/pinch-strip feedback shall trigger immediate H-bridge cut-off and reversal within FHTI <=100 ms *(assumption)*; safe state = motor off / reversed to compliant opening; ASIL-B runnables partitioned from QM comfort runnables per ISO 26262-9 [Ref 16]. | Independent detection prevents single-sensor stuck-at hazard and FFI violation. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-002`, `REQ-BD-SF-003`, [Ref 16] | Fault injection on current sense, Hall and pinch strip | `UC-SRF-01`, `UC-SRF-02` |
| `REQ-SRF-SF-003` | HWE | Hardware safety mechanism: eFuse overcurrent comparator, independent SBC watchdog and hardware H-bridge cut-off path shall act without MCU software intervention when current exceeds the calibrated trip threshold *(illustrative)*; dual-inverted motor-direction enables shall prevent stuck-high close. | Cover latent software faults and motor stall fire risk. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-004`, `REQ-BODY-SYS-023`, [Ref 12] | Bench short-circuit, stall and watchdog kick-out test | `UC-SRF-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SRF-SE-001` | SYS.2 | CAN FD `RoofCmd` and `CrashInhibitClose` I-PDUs shall be protected by SecOC MAC and freshness value through PduR/CSM; replay, MAC mismatch or freshness rollback shall be rejected and logged [Ref 3]. | Prevent forged close or replay while preserving independently E2E-monitored crash inhibit. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-004` | SecOC negative test with replayed and truncated MAC | `UC-SRF-01`, `UC-SRF-05` |
| `REQ-SRF-SE-002` | SWE.1 | Protected diagnostic writes to pinch thresholds, reversal travel and Hall end-stop calibration shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM-backed storage with anti-rollback counter [Ref 5, Ref 17]. | Block unauthorised weakening of anti-pinch calibration and downgrade. | Security P0 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS authentication bypass and signed-rollback test | `UC-SRF-03`, `UC-SRF-06` |
| `REQ-SRF-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation, LIN NAD spoofing and SOME/IP service offers; security events shall be forwarded to `ECU-SY-SEC` without exposing key material. | Bound diagnostic and service attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Fuzz test on DoIP, SOME/IP-SD and LIN NAD | `UC-SRF-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SRF-DI-001` | SYS.2 | The ECU shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP/CAN FD with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* and UDSonLIN `0x3C`/`0x3D` for local switch/pinch responders [Ref 5, Ref 6]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002` | UDS conformance and UDSonLIN multi-frame test | `UC-SRF-06` |
| `REQ-SRF-DI-002` | SWE.1 | On any pinch reversal, stall or sensor fault the ECU shall store a DTC snapshot of battery voltage, ambient/junction temperature, motor current, Hall position, pinch-strip state and nuisance-reversal counter *(illustrative)*, and report reversal count for field diagnostics. | Field root cause and anti-pinch performance traceability. | ASIL-B *(illustrative)* / P1 | `REQ-BD-DI-003`, `REQ-BODY-SYS-021` | Fault injection plus `0x19` snapshot readback | `UC-SRF-01`, `UC-SRF-04` |
| `REQ-SRF-DI-003` | SWE.3 | `0x31` RoutineControl shall cover pinch-force learn, Hall end-stop learn, eFuse self-test and reversal-travel verification, storing pass/fail and checksum in NVM; unsafe routines are inhibited while roof motion is active *(illustrative)* [Ref 5]. | Traceable EOL and service calibration. | ASIL-B *(illustrative)* / P1 | `REQ-BD-DI-004`, [Ref 5] | EOL HIL plus motion-inhibit test | `UC-SRF-03`, `UC-SRF-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SRF-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent tilt/slide channels and pinch-strip inputs at a configuration gate; invalid CRC defaults to one-touch close disabled with current-only anti-pinch active. | One binary family with deterministic safe fallback. | QM / ASIL-B *(illustrative)* / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-004` | Variant matrix HIL and NVM CRC corruption test | `UC-SRF-03`, `UC-SRF-06` |
| `REQ-SRF-CF-002` | SWE.2 | LDF, NAD tables, Hall end-stop limits and eFuse trip curves shall be variant-generated with CRC-protected calibration sets and bound to wire gauge and I2t curve (G-09) [Ref 6, Ref 7, Ref 12]. | Avoid frame collision and wire damage. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004`, G-09 | LDF static audit and eFuse I2t bench trace | `UC-SRF-03` |
| `REQ-SRF-CF-003` | SWE.2 | Market coding shall select UN R21 / GB 11552 or FMVSS No. 118 reversal-travel acceptance predicates by data without modifying safety mechanism source code *[normative differences]* [Ref 8, Ref 10, Ref 11]. | Regulatory compliance by configuration. | ASIL-B *(illustrative)* / P1 | `REQ-BD-CF-003`, [Ref 8, Ref 11] | Market-coding regulatory bench with test rods | `UC-SRF-01` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SRF-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, `E2EXf` via RTE [Ref 2] and SecOC MAC + freshness on `RoofCmd` [Ref 3]; `CrashInhibitClose` carries independent E2E and top priority. | Interoperable, tamper-evident zone commands. | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-001`, `REQ-BD-IF-004` | Bus trace with CRC/counter/MAC fault injection | `UC-SRF-01`, `UC-SRF-05` |
| `REQ-SRF-IF-002` | SWE.2 | LIN switch and pinch-strip frames shall use 1–8 data bytes with PID parity and enhanced checksum; diagnostic `0x3C`/`0x3D` uses classic checksum; safety-relevant Hall/pinch frames add a payload counter *(illustrative)* [Ref 6, Ref 7]. | Detect stale or corrupted local sensor data. | ASIL-B *(illustrative)* / P1 | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter injection | `UC-SRF-02`, `UC-SRF-06` |
| `REQ-SRF-IF-003` | SWE.1 | `RoofStatus`, `PinchReversalCount` and `SunroofPosition` over CAN FD / SOME-IP shall publish position in mm with explicit invalid/stale flags and a 100 ms *(illustrative)* heartbeat; loss of heartbeat shall never assert a new close command. | Closed-loop status without stale-command hazards. | ASIL-B *(illustrative)* / P1 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Gateway SiL heartbeat-loss test | `UC-SRF-01`, `UC-SRF-05` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SRF-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 supply code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start and load dump test A or B per vehicle electrical architecture; 24 V `VAR-CVAN-001` uses code E 10–32 V [Ref 13]. Anti-pinch function shall remain operative over 9–16 V and −30 °C to 80 °C *[normative]* [Ref 12]. | Electrical stress survival with anti-pinch available in specified range. | ASIL-B *(illustrative)* / P0 | `REQ-BD-EN-001`, `REQ-BD-EN-004`, [Ref 12, Ref 13] | ISO 16750-2 bench plus cold/hot pinch test | `UC-SRF-02`, `UC-SRF-04` |
| `REQ-SRF-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 14]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 13]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC test reports | `UC-SRF-04` |
| `REQ-SRF-EN-003` | HWE | H-bridge and eFuse channels shall derate on junction-temperature rise and cut back before thermal shutdown *(derate 110 °C / cut-off 125 °C illustrative)*; outputs shall survive LV 124 E-22 3× nominal for 30 min at `Tmax` where applicable [Ref 14, G-09]. | Prevent motor/driver thermal damage and loss of reversal capability. | ASIL-B *(illustrative)* / P1 | `REQ-BD-EN-003`, `REQ-BD-SF-004`, G-09 | Thermal chamber load test and eFuse trip measurement | `UC-SRF-04` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

Development levels follow [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping). Every development artefact carries `**Status**: Approved` before its paired test plan executes; each `**Implements**:` directive names a requirement or development artefact from the preceding level.

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-SRF-001` | D4 sunroof intent: compliant anti-pinch reversal, road-bump discrimination, crash inhibit, safe diagnostics across `VAR-*` | `ATP-SRF-001` (Acceptance Test Plan) | Vehicle-level regulatory and customer acceptance | `REQ-SRF-FN-001`..`003`, `REQ-BD-SF-001` | **Status**: Approved |
| `SYS.1` | `SYS1-SRF-001` | Vehicle functional and safety goals: reverse before 100 N in 4–200 mm [Ref 8, Ref 10, Ref 11], compliant reopening, HARA confirmation of ASIL A vs B (G-03) | `ATP-SRF-002` (Vehicle Acceptance) | UN R21 / GB 11552 / FMVSS 118 test-rod witness and HARA sign-off | `REQ-SRF-FN-001`, `REQ-SRF-SF-001`, `HAZ-BD-001` | **Status**: Approved |
| `SYS.2` | `SYS2-SRF-001` | Allocation to `ZCU-FL` I/O island (G2 + G1), CAN FD + LIN, TSR dual-channel plausibility, FHTI <=100 ms *(assumption)*, SecOC/E2EXf | `STP-SRF-001` (System Test Plan) | HIL FHTI, test-rod reversal, crank dip and crash inhibit | `REQ-SRF-PT-001`, `REQ-SRF-SF-002`, `REQ-SRF-IF-001` | **Status**: Approved |
| `HWE` | `HWE-SRF-001` | H-bridge, eFuse comparator, current/Hall/pinch-strip sensing, SBC watchdog and hardware cut-off, ISO 16750-2 / LV 124 limits | `STP-SRF-002` (Hardware Integration Test) | Bench stall, short circuit, E-19/E-22, thermal derate and cut-off timing | `REQ-SRF-EN-001`..`003`, `REQ-SRF-SF-003` | **Status**: Approved |
| `SWE.1` | `SWE1-SRF-001` | Software safety and security requirements: dual-channel pinch detection, dual-inverted direction enable, E2E checks, SecOC rejection, FFI, Dem reporting | `ITP-SRF-001` (Software Integration Test Plan) | SiL/vECU sensor-fault, E2E, SecOC and diagnostic verification | `REQ-SRF-FN-002`, `REQ-SRF-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-SRF-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 2/5/20 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..5] | `ITP-SRF-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-SRF-PT-002`, `REQ-SRF-DI-001`, `REQ-SRF-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-SRF-001` | Module/detailed design: per-SWC state machines, bump-vs-pinch filter, reversal-travel predicates, bounded loops and error codes | `UTP-SRF-001` (Unit Test Plan) | Unit boundary, sensor fault injection, state coverage, WCET | `REQ-SRF-DI-002`, `REQ-SRF-CF-003`, `REQ-SRF-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-SRF-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted direction word, explicit init, Dem call | `UTP-SRF-002` (Unit Verification Report) | Static analysis, MC/DC on safety guards, object-code and compiler check | `REQ-SRF-SF-002`, `REQ-SRF-SE-002` | **Status**: Approved |

### 4.2 Paired test plan matrix and `**Implements**:` directives

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-SRF-001`..`002` | `DOM-SRF-001`, `SYS1-SRF-001` | `REQ-SRF-FN-001`..`003`, `REQ-SRF-SF-001` | `**Status**: Approved` on `SYS.1` | All `UC-SRF-01`..`06` pass; 4–200 mm force trace below 100 N; market reopen witness |
| System | `STP-SRF-001`..`002` | `SYS2-SRF-001`, `HWE-SRF-001` | **Implements**: `SYS2-SRF-001`, `HWE-SRF-001` | `**Status**: Approved` on `HWE` | HIL FHTI, crash inhibit, E-19/E-22 and thermal cut-off pass |
| Integration | `ITP-SRF-001`..`002` | `SWE1-SRF-001`, `SWE2-SRF-001` | **Implements**: `SWE1-SRF-001`, `SWE2-SRF-001` | `**Status**: Approved` on `SWE.2` | E2E/SecOC, UDS/UDSonLIN, market coding and end-stop learn pass |
| Unit | `UTP-SRF-001`..`002` | `SWE3-SRF-001`, `SWE4-SRF-001` | **Implements**: `SWE3-SRF-001`, `SWE4-SRF-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean; branch coverage on reversal guards; WCET within budget |

`SWE1-SRF-001` **Implements**: `SYS2-SRF-001`; `SWE2-SRF-001` **Implements**: `SWE1-SRF-001`; `SWE3-SRF-001` **Implements**: `SWE2-SRF-001`; `SWE4-SRF-001` **Implements**: `SWE3-SRF-001`. **Status**: Approved *(pending OEM HARA, TARA and pinch-bench calibration sign-off)*.

### 4.3 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-SRF-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-SRF-001`/`002`, `HAZ-BD-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-SRF-001`, `STP-SRF-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-SRF-001` | HARA / FTA / FMEA for sunroof anti-pinch and motor stall | Feeds `SYS1-SRF-001` Safety Goal and `SYS2-SRF-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-SRF-001`, `ITP-SRF-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-SRF-001`, `UTP-SRF-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-SRF-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.4 Diagram — pinch event, reversal and diagnostic sequence

```mermaid
sequenceDiagram
  participant "HMI or HPC" as HPC
  participant "SWC-SRF-DRIVE" as DRV
  participant "SWC-SRF-PINCH" as PINCH
  participant "H-bridge and sensors" as HW
  participant "Dem and Dcm" as DEM
  HPC->>DRV: "RoofCmd express close with SecOC and E2E"
  DRV->>HW: "Dual-inverted close enable and PWM"
  HW-->>PINCH: "Motor current and Hall velocity"
  HW-->>PINCH: "Obstruction current rise in 4 to 200 mm zone"
  PINCH->>HW: "H-bridge cut-off and reverse command within FHTI"
  HW-->>DRV: "Hall position moving open"
  DRV->>DEM: "Dem pinch reversal event with snapshot"
  PINCH-->>DRV: "Reversal travel >= compliant threshold"
  DRV-->>HPC: "RoofStatus reversed and one-touch close inhibited"
```

Traces: `REQ-SRF-FN-001`, `REQ-SRF-PT-001`, `REQ-SRF-DI-002`, [Ref 8, Ref 11].

---

## 5. Per-SWC Design (3 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|
| `SWC-SRF-PINCH` | `SWC-BD-SRF-PINCH` | ASIL-B | Dual-channel pinch/bump discrimination and reversal decision within FHTI |
| `SWC-SRF-DRIVE` | `SWC-BD-SRF-DRIVE` | ASIL-B | H-bridge tilt/slide drive, dual-inverted enables, stall/thermal/hardware cut-off |
| `SWC-SRF-POS-DIAG` | `SWC-BD-SRF-POS` + `SWC-BD-DIAG` | ASIL-B / QM | Hall end-stop learning, market reversal predicates, UDS/UDSonLIN diagnostics |

### 5.1 `SWC-SRF-PINCH` — Dual-Channel Pinch Detector and Reversal Arbiter

**Responsibility.** Fuse motor current, Hall velocity/position and optional pinch-strip feedback to detect obstructions before 100 N in the 4–200 mm zone while rejecting road bumps per QC/T 1210-2024 para 4.1.1 [Ref 8, Ref 10, Ref 12]; command immediate H-bridge cut-off and reversal within FHTI.

**Implements**: `SWE1-SRF-001`, `REQ-SRF-FN-001`, `REQ-SRF-FN-002`. **Status**: Approved.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  CURR["Motor current and derivative"] --> FUSE["Dual-channel plausibility fusion"]
  HALL["Hall velocity and position"] --> FUSE
  STRIP["Optional pinch strip"] --> FUSE
  BUMP["Chassis acceleration and road-bump model"] --> FUSE
  CFG["NVM pinch thresholds and market coding"] --> FUSE
  FUSE --> REV["Reversal and cut-off decision"]
  REV --> DRV["SWC-SRF-DRIVE H-bridge"]
  REV --> DEM["Dem reversal event"]
  WDG["SBC watchdog"] --> REV
```

Traces: `REQ-SRF-FN-001`, `REQ-SRF-SF-002`, `REQ-SRF-CF-003`, [Ref 8, Ref 12].

#### 5.1.2 Decision flowchart

```mermaid
flowchart TD
  START["2 ms pinch runnable entry"] --> CFG["Variant and NVM CRC valid"]
  CFG -->|"No"| SAFE["Inhibit express close, current-only pinch, Dem"]
  CFG -->|"Yes"| ZONE["Closing in 4 to 200 mm zone"]
  ZONE -->|"No"| MON["Monitor current and Hall plausibility"]
  ZONE -->|"Yes"| BUMP["Road-bump signature vs pinch signature"]
  BUMP -->|"Bump only"| MON
  BUMP -->|"Pinch on current OR Hall OR strip"| REV["Cut H-bridge and command reverse"]
  MON --> PL["Sensor plausibility fault"]
  PL -->|"Yes"| SAFE2["Motor off and Dem sensor fault"]
  PL -->|"No"| OUT["Publish PinchStatus"]
  REV --> TRAVEL["Drive reversal until compliant opening"]
  TRAVEL --> DEM["Dem reversal and nuisance counter"]
  SAFE --> DEM
  SAFE2 --> DEM
```

Traces: `REQ-SRF-FN-002`, `REQ-SRF-DI-002`; thresholds *(illustrative)* pending 100 N test-bench calibration.

#### 5.1.3 Interaction sequence (obstruction reversal with dual-channel confirmation)

```mermaid
sequenceDiagram
  participant "SWC-SRF-DRIVE" as DRV
  participant "SWC-SRF-PINCH" as PINCH
  participant "Current and Hall sensing" as SENS
  participant "H-bridge" as HB
  participant "Dem" as DEM
  DRV->>PINCH: "Closing active and zone 4 to 200 mm"
  SENS-->>PINCH: "Current slope rising and Hall velocity falling"
  PINCH->>HB: "Immediate cut-off within FHTI"
  PINCH->>DRV: "Reversal request with dual-inverted word"
  DRV->>HB: "Reverse enable and PWM"
  HB-->>SENS: "Motor current and Hall position"
  SENS-->>PINCH: "Opening confirmed >= compliant travel"
  PINCH->>DEM: "Dem pinch reversal with current and position snapshot"
```

Traces: `REQ-SRF-PT-001`, `REQ-SRF-SF-002`, `REQ-SRF-FN-001`.

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "PINCH_IDLE" as IDLE
  state "MONITOR_CLOSE" as MON
  state "BUMP_REJECT" as BUMP
  state "REVERSING" as REV
  state "SENSOR_FAULT" as FAULT
  state "COMPLIANT_OPEN" as OPEN
  [*] --> IDLE
  IDLE --> MON: "Close command valid"
  MON --> BUMP: "Bump signature classified"
  BUMP --> MON: "Close motion resumed"
  MON --> REV: "Pinch signature on either channel"
  REV --> OPEN: "Compliant reopening position reached"
  OPEN --> IDLE: "Reset and command cleared"
  MON --> FAULT: "Channel disagreement or ADC invalid"
  FAULT --> IDLE: "Fault cleared and relearned"
```

Traces: `REQ-SRF-FN-001`, `REQ-SRF-FN-002`, `REQ-SRF-SF-002`.

#### 5.1.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Motor current and derivative, Hall velocity/position, pinch-strip state, chassis acceleration, NVM pinch thresholds, market predicate coding, `PowerModeState`. |
| **Outputs** | `PinchReversalReq`, `HBridgeCutOffReq`, `PinchStatus`, `NuisanceReversalCount`, `Dem` events. |
| **Scheduling** | 2 ms cyclic runnable in ASIL-B partition; hardware comparator path independent of scheduler; WCET <= 30 % of period *(illustrative)* [Ref 15, Ref 16]. |
| **Calibration** | Current slope threshold, Hall velocity drop, bump filter window, temperature/ageing compensation, reversal travel predicate *(illustrative)* to be calibrated against 100 N / 4–200 mm test-bench traces across 9–16 V and −30 °C to 80 °C [Ref 8, Ref 12]. |
| **Failure modes / DTC / UDS** | Pinch reversal event `B2211-01` *(illustrative)*; current-sensor plausibility `B2211-02` *(illustrative)*; Hall channel disagreement `B2211-03` *(illustrative)*; reversal timeout `B2211-04` *(illustrative)*; read via `0x19`, clear via `0x14`, pinch learn via `0x31` [Ref 5]. |

---

### 5.2 `SWC-SRF-DRIVE` — H-Bridge Motor Drive and Hardware Cut-Off

**Responsibility.** Convert validated tilt/slide and reversal requests into dual-inverted H-bridge direction enables with current/temperature supervision; enforce crash inhibit, cold-crank shed, motor stall cut-off and hardware comparator cut-off independent of MCU software [Ref 12, Ref 13].

**Implements**: `SWE1-SRF-001`, `REQ-SRF-FN-003`, `REQ-SRF-SF-003`. **Status**: Approved.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  CMD["RoofCmd and ReversalReq"] --> E2E["RTE E2EXf and SecOC check"]
  CRASH["CrashInhibitClose and ShedCommand"] --> ARB["Drive arbiter"]
  E2E --> ARB
  ARB --> DIR["Dual-inverted direction enable"]
  SUP["eFuse comparator and thermal sense"] --> DIR
  DIR --> HB["H-bridge pre-driver"]
  HB --> M["Tilt and slide motor"]
  SBC["SBC independent watchdog"] --> CUT["Hardware cut-off gate"]
  CUT --> HB
  ARB --> DEM["Dem stall and cut-off reporting"]
```

Traces: `REQ-SRF-FN-003`, `REQ-SRF-SF-003`, `REQ-SRF-EN-003`.

#### 5.2.2 Decision flowchart

```mermaid
flowchart TD
  START["5 ms drive runnable entry"] --> CFG["Variant and NVM CRC valid"]
  CFG -->|"No"| SAFE["All H-bridge enables off and Dem"]
  CFG -->|"Yes"| E2E["E2E CRC counter Data-ID and SecOC OK"]
  E2E -->|"No"| HOLD["Motor off, hold last safe state, Dem"]
  E2E -->|"Yes"| INH["Crash inhibit or shed active"]
  INH -->|"Yes"| STOP["Inhibit closing, allow opening or stop"]
  INH -->|"No"| REV["Reversal request active"]
  REV -->|"Yes"| OPEN["Drive reverse until compliant opening"]
  REV -->|"No"| TRIP["eFuse or hardware comparator trip"]
  OPEN --> TRIP
  TRIP -->|"Yes"| CUT["Hardware cut-off and latch-off"]
  TRIP -->|"No"| STALL["Motor stall timeout 2 s and no Hall progress"]
  STALL -->|"Yes"| LATCH["Latch DTC and disable drive"]
  STALL -->|"No"| TEMP["Junction above derate threshold"]
  TEMP -->|"Yes"| DERATE["PWM duty derate"]
  TEMP -->|"No"| DRIVE["Apply dual-inverted enable and drive"]
  DERATE --> DRIVE
  CUT --> DEM["Dem snapshot voltage current position"]
  LATCH --> DEM
```

Traces: `REQ-SRF-FN-003`, `REQ-SRF-EN-003`; stall timeout *(illustrative)*.

#### 5.2.3 Interaction sequence (crash inhibit and hardware stall cut-off)

```mermaid
sequenceDiagram
  participant "ECU-CH-SRS" as SRS
  participant "SWC-SRF-DRIVE" as DRV
  participant "eFuse and SBC" as HW
  participant "H-bridge" as HB
  participant "Dem" as DEM
  SRS->>DRV: "CrashUnlockReq and CrashInhibitClose with E2E"
  DRV->>HB: "Clear close enable, allow opening"
  DRV->>HB: "Dual-inverted close word invalid"
  HW-->>DRV: "Overcurrent comparator trip"
  HW->>HB: "Hardware cut-off without MCU intervention"
  DRV->>DEM: "Dem stall and overcurrent snapshot"
```

Traces: `REQ-BD-FN-004`, `REQ-SRF-SF-003`, `REQ-SRF-EN-003`.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "MOTOR_OFF" as OFF
  state "CLOSING" as CLOSE
  state "OPENING" as OPEN
  state "REVERSING" as REV
  state "STALL_LATCH" as STALL
  state "EFUSE_TRIP" as TRIP
  state "CRASH_INHIBIT" as CRASH
  [*] --> OFF
  OFF --> CLOSE: "E2E OK and close command"
  OFF --> OPEN: "E2E OK and open command"
  CLOSE --> REV: "PinchReversalReq"
  REV --> OPEN: "Compliant travel confirmed"
  OPEN --> OFF: "End-stop reached"
  CLOSE --> CRASH: "Valid crash or shed inhibit"
  OPEN --> CRASH: "Valid crash or shed inhibit"
  CRASH --> OFF: "All close enables cleared"
  CLOSE --> STALL: "Stall timeout and no Hall progress"
  CLOSE --> TRIP: "Hardware comparator trip"
  OPEN --> TRIP: "Hardware comparator trip"
  STALL --> OFF: "Fault cleared and calibrated retry"
  TRIP --> OFF: "Ignition cycle or UDS 0x14 clear"
```

Traces: `REQ-SRF-FN-003`, `REQ-SRF-SF-003`, `REQ-BD-EN-004`.

#### 5.2.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `RoofCmd`, `ReversalReq`, `CrashInhibitClose`, `ShedCommand`, `PowerModeState`, current and temperature ADC, Hall feedback, NVM eFuse curves. |
| **Outputs** | H-bridge PWM and direction, dual-inverted safety enable word, `DriveStatus`, `Dem` events. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; hardware comparator cut-off path <=20 ms *(assumption)*; WCET <=30 % of period *(illustrative)* [Ref 15, Ref 16]. |
| **Calibration** | H-bridge current limit, I2t wire curve, stall timeout 2 s *(illustrative)*, derate 110 °C / cut-off 125 °C *(illustrative)*; CRC-protected NVM by `VAR-*` [G-09]. |
| **Failure modes / DTC / UDS** | Motor stall `B2211-04` *(illustrative)*; short to ground `B2211-05` *(illustrative)*; overcurrent/thermal cut-back `B2211-06` *(illustrative)*; E2E invalid `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, eFuse self-test via `0x31` [Ref 5, Ref 13]. |

---

### 5.3 `SWC-SRF-POS-DIAG` — Position Learning, Market Policy and Diagnostics

**Responsibility.** Learn and validate closed/vented Hall end-stops, select market reversal-travel predicates (UN R21 / GB 11552 / FMVSS 118), gateway UDS/UDSonLIN diagnostics and protect calibration behind `0x27`/`0x29` [Ref 5, Ref 6, Ref 8, Ref 11].

**Implements**: `SWE1-SRF-001`, `REQ-SRF-DI-003`, `REQ-SRF-CF-003`. **Status**: Approved.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  HALL["Hall pulses and end-stop switches"] --> POS["Position estimator and plausibility"]
  NVM["NVM learned end-stops and market code"] --> POL["Reversal predicate selector"]
  CMD["Authenticated RoofCmd"] --> POL
  POS --> POL
  POL --> DRV["SWC-SRF-DRIVE target position"]
  DCM["Dcm UDS L5 to L7"] --> GW["Diagnostic gateway"]
  AUTH["0x27 SecurityAccess or 0x29 Authentication"] --> GW
  GW --> LIN["UDSonLIN 0x3C and 0x3D responders"]
  GW --> DEM["Dem and NVM calibration result"]
```

Traces: `REQ-SRF-DI-001`, `REQ-SRF-DI-003`, `REQ-SRF-CF-003`, `REQ-SRF-SE-002`.

#### 5.3.2 Decision flowchart

```mermaid
flowchart TD
  START["20 ms position and diag runnable"] --> CRC["NVM end-stop and market CRC valid"]
  CRC -->|"No"| SAFE["Conservative limits, express close off, Dem"]
  CRC -->|"Yes"| DIAG["UDS request pending"]
  DIAG -->|"Yes"| AUTH["0x27 or 0x29 passed for protected routine"]
  AUTH -->|"No"| NEG["UDS negative response and security event"]
  AUTH -->|"Yes"| RUN["Execute 0x31 pinch or end-stop learn"]
  DIAG -->|"No"| HALL["Hall position plausible vs end-stops"]
  HALL -->|"No"| FAULT["Position invalid flag and Dem"]
  HALL -->|"Yes"| PRED["Apply market reversal predicate"]
  PRED --> END["Publish SunroofPosition and PinchStatus"]
  RUN --> END
  NEG --> END
  FAULT --> END
  SAFE --> END
```

Traces: `REQ-SRF-DI-001`, `REQ-SRF-CF-001`, `REQ-SRF-CF-003`.

#### 5.3.3 Interaction sequence (end-stop learn under UDS authentication)

```mermaid
sequenceDiagram
  participant "Tester" as TST
  participant "Dcm on ZCU-FL" as DCM
  participant "SWC-SRF-POS-DIAG" as POS
  participant "SWC-SRF-DRIVE" as DRV
  participant "Hall and motor" as HW
  TST->>DCM: "UDS 0x27 or 0x29 authentication"
  DCM-->>TST: "Positive response"
  TST->>DCM: "UDS 0x31 Hall end-stop and pinch learn"
  DCM->>POS: "Gated routine request"
  POS->>DRV: "Slow teach motion with pinch active"
  HW-->>POS: "Hall end-stop and current trace"
  POS->>POS: "Compute thresholds and CRC"
  POS-->>DCM: "Routine result and checksummed NVM write"
  TST->>DCM: "UDS 0x19 read reversal verification DTC"
```

Traces: `REQ-SRF-DI-002`, `REQ-SRF-DI-003`, `REQ-SRF-SE-002`.

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "POS_INIT" as INIT
  state "POS_TRACK" as TRACK
  state "POS_LEARN" as LEARN
  state "POS_INVALID" as INVALID
  state "DIAG_SESSION" as DIAG
  [*] --> INIT
  INIT --> TRACK: "Learned end-stops CRC valid"
  INIT --> INVALID: "NVM corrupt or absent"
  TRACK --> LEARN: "Authenticated UDS 0x31"
  LEARN --> TRACK: "Result checksummed in NVM"
  TRACK --> INVALID: "Hall plausibility failure"
  INVALID --> LEARN: "Service relearn authorised"
  TRACK --> DIAG: "Diagnostic session active"
  DIAG --> TRACK: "S3Server timeout"
```

Traces: `REQ-SRF-CF-001`, `REQ-SRF-DI-003`.

#### 5.3.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Hall pulses, end-stop switches, NVM end-stop/market tables, `Dcm` requests, authentication status, `SunroofPosition` feedback. |
| **Outputs** | Validated `SunroofPosition` in mm, `PositionInvalid` flag, market reversal predicate, UDSonLIN `0x3C` frames, `Dem` events, checksummed NVM. |
| **Scheduling** | 20 ms cyclic runnable in QM/ASIL-B partitioned task; UDS gateway in 10 ms diagnostic task; WCET <=30 % of period *(illustrative)* [Ref 1, Ref 5]. |
| **Calibration** | End-stop offsets, reversal travel predicates, P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)*, NAD map [Ref 6, Ref 8, Ref 11]. |
| **Failure modes / DTC / UDS** | Hall end-stop drift `B2211-07` *(illustrative)*; NVM CRC `B2211-08` *(illustrative)*; LIN responder timeout `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, learn via `0x31` [Ref 5, Ref 6]. |

---

### 5.4 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define SRF_CLOSE_OK        UINT16_C(0xA55Cu)
#define SRF_CLOSE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  pinch_detected;
} Srf_CloseEnableType;

static Srf_CloseEnableType g_srf_close = {
    SRF_CLOSE_OK, SRF_CLOSE_INVERSE, 0u, 0u, 0u
};

uint8_t Srf_IsCloseEnableValid(const Srf_CloseEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == SRF_CLOSE_OK) &&
        (p->inverse == SRF_CLOSE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->pinch_detected == 0u)) {
        ret = 1u;
    }
    return ret;
}
/* On any pinch, E2E or SecOC fault: invalidate the dual-inverted close word,
   command reversal or motor off, and call Dem_SetEventStatus. */
```

Traces: `REQ-SRF-SF-002`, `REQ-SRF-SF-003`, `REQ-SRF-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Pinch obstruction in 4–200 mm | Dual current/Hall/strip plausibility | H-bridge cut-off and reversal to compliant opening | `B2211-01` | `0x19`, `0x31` pinch learn | `REQ-SRF-FN-001` |
| Current or Hall sensor fault | Channel disagreement and range check | Motor off, express close inhibited | `B2211-02`, `B2211-03` | `0x19` snapshot, `0x22` sensor DID | `REQ-SRF-SF-002` |
| Motor stall / reversal timeout | Hall no-progress and stall timer | Hardware cut-off and latch-off | `B2211-04`, `B2211-05` | `0x19`, `0x14` | `REQ-SRF-SF-003` |
| Thermal overload or overcurrent | Junction model + eFuse comparator | PWM derate then hardware cut-off | `B2211-06` | `0x22` temperature DID | `REQ-SRF-EN-003` |
| Hall end-stop / NVM CRC invalid | Double-buffer CRC + end-stop plausibility | Conservative limits, one-touch close off | `B2211-07`, `B2211-08` | `0x31` restore calibration | `REQ-SRF-CF-001` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Reject PDU, motor off, security event | `U0100` | `0x19`, `0x27` gate for writes | `REQ-SRF-SE-001` |
| Crash signal lost heartbeat | Independent E2E monitor | **No** spurious crash inhibit; valid crash message dominates | `U0100` | `0x19` | `REQ-BD-IF-004` |

---

## Reality Cross-Check

- **Normative vs illustrative numbers.** The 100 N pinch ceiling within 4–200 mm at the sliding roof leading edge or tilting roof trailing edge, rod stiffness 10 ± 0.5 N/mm (UN R21 / GB 11552) and FMVSS No. 118 rod stiffness >=65 N/mm for <=25 mm rods / >=20 N/mm for >25 mm rods are normative *[Ref 8, Ref 9, Ref 10, Ref 11]*. Reopening options differ between UN R21 / GB 11552 (>=200 mm rod clearance, initial position, >=50 mm more open, or maximum tilt angle) and FMVSS 118 S5.2 (initial position, >=125 mm more open, or 200 mm rod clearance) and are selected by market coding. QC/T 1210-2024 paras 4.1–4.2.2 adds 9–16 V, −30 °C to 80 °C and bump-vs-pinch discrimination [Ref 12]. FHTI <=100 ms, <=20 ms hardware cut-off, 2 ms/5 ms/20 ms tasks, stall timeout and DTC hex values remain *(assumption)* / *(illustrative)*.
- **ASIL provisionality (G-03).** ASIL-B is the catalogue allocation; published ISO 26262 HARA case literature classifies "avoid unintended closing" of a power window at **ASIL A** with CRC + counter on CAN requests giving 99 % diagnostic coverage [Ref 15]. UN R21 / GB 11552 / FMVSS 118 are performance regulations, **not** ASIL classifications. OEM HARA must settle ASIL A vs B and the FTTI from measured 100 N traces. ISO 26262-9:2018 Clause 5.4.9 / Table 1 governs ASIL decomposition and coexistence criteria; no FFI claim is made without a partition proof [Ref 16].
- **Logical function vs smart edge node (G-02, G-11).** A sunroof anti-pinch loop may live in a persistent smart roof edge ECU with local H-bridge and pinch sensor rather than entirely in `ZCU-FL`; logic failover to a peer ZCU cannot replace the local power stage without duplicated hardware [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-02, G-11.
- **AUTOSAR CP mechanism precision.** E2EXf is invoked by the RTE over a QM black channel and the receiving SWC must evaluate the return code [Ref 2]; SecOC is at PduR with CSM and a Freshness Manager [Ref 3]; Dcm handles OSI layers 5–7 [Ref 5]. `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026 [Ref 5].
- **Parked current (G-01) and eFuse (G-09).** Superseded mA-class 01c targets are replaced by <100 µA per 12 V ECU *(sourced OEM target)* measured with LV 124 E-19 after 2 h soak [Ref 14, G-01]. Each eFuse channel must be bound to wire gauge, inrush, I2t curve and thermal derate [G-09].
- **Electrical, EMC, SOTIF and OTA scope.** ISO 16750-2:2023 explicitly excludes EMC [Ref 13]; LV 124 Part I is not an EMC standard [Ref 14]. ISO 21448:2022 SOTIF applies where sensor-based bump vs pinch inference is used *(assumption)* [Ref 18]. UN R156 01 series (in force 2026-06-04) governs signed A/B updates and anti-rollback of pinch calibration [Ref 17].
- **Open calibration ledger.** OEM HARA/ASIL sign-off; 100 N / 4–200 mm test-rod traces over temperature and supply; reversal travel predicate per market; bump filter and nuisance-reversal counter thresholds; µA sleep allocation and wake duty; eFuse I2t vs wire gauge; LDF/NAD map; production DID/RID/DTC numbers; 24 V supply-code qualification.

---

## References

1. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [classic platform overview](https://www.autosar.org/standards/classic-platform) (accessed 2026-12-26).
2. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_FO_PRS_E2EProtocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) (accessed 2026-12-26).
3. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR_CP_TR_Methodology R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_Methodology.pdf) and [AUTOSAR_FO_EXP_SafetyOverview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf) (accessed 2026-12-26).
5. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) and [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-26).
6. LIN-CiA. [LIN 2.2A specification](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf); ISO. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) and [ISO 14229-7 sample (0x3C/0x3D, NAD)](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) (accessed 2026-12-26).
7. ISO. [ISO 17987-1 road vehicles — LIN](https://www.iso.org/standard/66365.html) (accessed 2026-12-26).
8. EUR-Lex. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements (100 N, 4–200 mm, >=50 mm reopen, 200 mm rod)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) (accessed 2026-12-26).
9. UNECE. [UN Regulation No. 21, Rev.2 Amendment 4 (interior fittings)](https://unece.org/sites/default/files/2025-08/R021r2am4e.pdf) and [UN R21 5.8.3 consolidated PDF](https://www.mlit.go.jp/jidosha/un/UN_R021.pdf) (accessed 2026-12-26).
10. GB 11552-2009. [Passenger car interior fittings, para 4.8.3 electric window/roof anti-pinch](https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf) (accessed 2026-12-26).
11. eCFR. [49 CFR 571.118 — FMVSS No. 118, S5 automatic reversal (100 N, 4–200 mm rod, >=125 mm reopen)](https://www.ecfr.gov/current/title-49/section-571.118) and [Federal Register E9-21042 rod-stiffness comparison](https://www.federalregister.gov/documents/2009/09/01/E9-21042/federal-motor-vehicle-safety-standards-power-operated-window-partition-and-roof-panel-systems) (accessed 2026-12-26).
12. QC/T 1210-2024. [Anti-pinch system for automobile, paras 4.1–4.2.2 (9–16 V, −30 °C to 80 °C, bump discrimination, sunroof <=100 N)](https://www.chinesestandard.net/PDF.aspx/QCT1210-2024) (accessed 2026-12-26).
13. ISO. [ISO 16750-2:2023 — environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
14. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t — Part I: Electrical requirements and tests (E-01..E-23)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [low quiescent-current automotive design note SSZT115 (<100 µA per 12 V ECU target)](https://www.ti.com/lit/ta/sszt115/sszt115.pdf) (accessed 2026-12-26).
15. [ISO 26262 power-window anti-pinch case study (ASIL A for unintended closing, 99 % diagnostic coverage with CRC + counter)](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf) (accessed 2026-12-26).
16. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
17. UNECE. [UN Regulation No. 156, 01 series (software updates and SUMS, in force 2026-06-04)](https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system) (accessed 2026-12-26).
18. ISO. [ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF)](https://www.iso.org/standard/77490.html) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md).

