# ECU-BD-PTG ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-ptg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-ptg.md).

# ECU-BD-PTG — Power Tailgate ECU: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-PTG` · **Canonical name:** Power Tailgate ECU · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `USER-26`, hosted in `ZCU-RR`, `S32K3` SoC class, `LIN, CAN FD, anti-pinch`, ASIL-B *(illustrative pending OEM HARA)*, placement `ZCU` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) section 5).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md).

**Evidence convention.** **FMVSS No. 118 does not apply to power-operated liftgates** (NHTSA legal interpretation, G-04) [Ref 11]; tailgate anti-pinch limits instead follow QC/T 1210-2024 para 4.2.4 (**<=50 N in pinch-strip zone, <=150 N in bottom zone, pause or reverse**) with 9–16 V and −30 °C to 80 °C operating conditions [Ref 10]. Door latch/retention requirements follow FMVSS No. 206 [Ref 11]. ASIL-B is the catalogue allocation pending OEM HARA (G-03); DTC hex codes, NADs, FHTI and currents are *(illustrative)* / *(assumption)*.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-PTG` is a **logical ECU function** hosted in `ZCU-RR` with a local safety-relevant I/O island (G2 + G1) controlling a power tailgate/liftgate motor, power latch, height memory and pinch-strip/bottom-zone anti-pinch [D4 domain derivation](../domains/04-body-comfort-lighting.md) §6. It complements `ECU-BD-KICK` (gesture auth), `ECU-BD-BCM` (central latch/alarm policy) and `ECU-BD-PEPS` (key proximity) while keeping the anti-pinch and hardware cut-off loop local to `ZCU-RR`.

1. **Boot and state reconstruction.** HSM-verified A/B image boots AUTOSAR CP R24-11 / R26-11; `SWC-PTG-HEIGHT-DIAG` reconstructs learned open/closed end-stops, saved height-memory stops and pinch thresholds from CRC-checked double-buffered NVM. Invalid NVM disables hands-free and height-memory close and forces full-supervision close *(assumption)*.
2. **Command authority and authentication.** `TailgateCmd` from HMI/HPC and `KickAuth` from `ECU-BD-KICK` are validated by SecOC MAC + freshness at PduR and E2EXf CRC/counter/Data-ID at RTE before RTE delivery [Ref 3, Ref 4]. Kick-gesture opening requires valid proximity authorisation from `ECU-BD-PEPS`/`ECU-BD-BCM` *(assumption)*.
3. **Pinch-strip and bottom-zone protection.** `SWC-PTG-PINCH` combines pinch-strip force (<=50 N norm) with motor-current/Hall force estimation for the bottom zone (<=150 N norm), discriminating road bumps from genuine obstructions over 9–16 V and −30 °C to 80 °C [Ref 10, Ref 12]. On detection it pauses or reverses motion within local FHTI *(assumption <=100 ms)*.
4. **Independent hardware cut-off.** eFuse overcurrent comparator, SBC independent watchdog and hardware H-bridge cut-off act without MCU software on stall or short circuit; dual-inverted direction enables prevent stuck-high close [Ref 10, Ref 14, G-09].
5. **Height memory and latch coordination.** `SWC-PTG-HEIGHT-DIAG` enforces a user-programmed opening height with end-stop learn (`0x31`) and coordinates the power latch with `ECU-BD-BCM` so that a closed tailgate cannot be left unlatched.
6. **Crash and low-voltage behaviour.** An E2E-valid crash signal from `ECU-CH-SRS` / `ECU-BD-BCM` inhibits all closing motion and unlocks the latch [D4 domain](../domains/04-body-comfort-lighting.md) `REQ-BD-FN-004`; cold-crank `ShedCommand` inhibits tailgate motion while retaining pinch monitoring and latch state [D4 domain](../domains/04-body-comfort-lighting.md) `REQ-BD-EN-004`.
7. **Parked current and failover honesty.** Always-on blocks target <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. Only logic (height policy, latch state) can fail over to a peer ZCU; the motor power stage cannot be host-swapped at runtime (G-11).
8. **Diagnostics and updates.** UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` over DoIP/CAN FD and UDSonLIN `0x3C`/`0x3D` for local kick/latch responders; protected calibration behind `0x27` SecurityAccess / `0x29` Authentication; UN R156 01-series signed A/B rollback preserves height memory and pinch thresholds [Ref 5, Ref 16].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-PTG` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Conditional local safety island.** Tailgate pinch reaction and H-bridge cut-off stay inside the `ZCU-RR` I/O island with local FHTI <=100 ms *(assumption)* and hardware cut-off <=20 ms, independent of `HPC-CENTRAL` and Ethernet [D4 domain](../domains/04-body-comfort-lighting.md) `REQ-BD-PT-001`, `REQ-BD-SF-004`. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** `ZCU-RR` hosts tailgate control logic, CAN FD zone access, LIN to kick/latch responders and the H-bridge/eFuse motor power stage [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5; a persistent smart tailgate edge ECU with local pinch loop is an allowed variant (G-02). |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** Hands-free choreography, cargo-height preferences and OTA campaign orchestration remain on `HPC-CENTRAL`; tailgate executes authenticated commands with local anti-pinch. |
| **G4** | Redundancy, portability, failover across hardware | **Logic failover only.** Latch policy and height preference may be mirrored on a peer ZCU; motor/latch power stages cannot be host-swapped at runtime without duplicated high-side drivers (G-11). |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** A legacy power-liftgate ECU with local obstacle sensors may persist during phased migration; no new pinch safety function is introduced under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-RR` control and I/O partition, LIN/CAN FD to `ECU-BD-KICK`, `ECU-BD-BCM` and power-latch responder; persistent smart tailgate edge node permitted (G-02). |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, lockstep core pair, fast ADC and SBC watchdog *(assumption)*. |
| **Software stack** | AUTOSAR CP R24-11 [Ref 1]: Application SWCs → RTE → Communication Services (`Com`, `PduR`, `CanIf`, `LinIf`, `SecOC`, `E2EXf`, `Dcm`) and System Services (`Dem`, `NvM`, `WdgM`, `FiM`) → MCAL (`Mcu`, `Fls`, `Can`, `Lin`, `Adc`, `Dio`, `Pwm`, `Gpt`) [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5]. |
| **Networks** | CAN FD zone bus (ISO 11898-1/-2, little-endian unless contract states otherwise), LIN 2.2A / ISO 17987 at 19.2 kbit/s typical within 1–20 kbit/s, 1–8 data bytes, PID parity and enhanced checksum; UDSonLIN `0x3C`/`0x3D` classic checksum [Ref 6, Ref 7]; 1000BASE-T1 SOME/IP comfort requests and DoIP diagnostics *(assumption)*. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 supply code A 6–16 V continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start and load dump test A or B per vehicle electrical architecture [Ref 13]. Anti-pinch functional operating range 9–16 V and −30 °C to 80 °C per QC/T 1210-2024 para 4.1.1 [Ref 10]. |
| **Supply envelope (24 V option)** | `VAR-CVAN-001` 24 V architecture uses ISO 16750-2:2023 code E 10–32 V and 36 V / 60 min [Ref 13]; QC/T 1210-2024 9–16 V test conditions do not transfer directly. |
| **Quiescent / output current** | <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V, with kick/wake duty budgeted separately *(assumption)* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01; LV 124 E-19 closed-circuit criterion after 2 h soak [Ref 14]. E-22 withstand 3× nominal for 30 min at `Tmax` where applicable; motor nominal current, stall trip and eFuse I2t curve are *(illustrative)* pending wire validation [G-09]. |
| **Thermal / EMC** | H-bridge derate at 110 °C and cut-back at 125 °C *(illustrative)*; ISO 16750-2 excludes EMC [Ref 13]; qualified separately under CISPR 25, ISO 11452 and UN R10. |
| **Safety / security** | ASIL-B *(illustrative, catalogue allocation)* for anti-pinch trap prevention and safe latch; QM for comfort height memory; SecOC/E2E and `0x27`/`0x29` gate on pinch calibration *(assumption)* [Ref 3, Ref 5, Ref 15]. FMVSS 206 latch/retention compliance applies to the tailgate latch [Ref 11]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-PTG` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | Manual hatch or simpler power liftgate, no hands-free kick, single pinch strip | `SWC-PTG-HEIGHT-DIAG` disables `KickAuth` and height memory; bottom-zone current estimator remains active |
| `VAR-PSUV-001` (premium SUV) | Power liftgate with hands-free kick, programmable height memory, dual pinch strip plus power latch | Full `0x31` height/pinch learn; QC/T 1210-2024 strip <=50 N / bottom <=150 N predicates active |
| `VAR-CVAN-001` (commercial van) | 24 V supply code E, reinforced cargo access duty, simplified or absent power liftgate | Configuration gate disables absent channels; if fitted, 24 V eFuse trip curve and code E qualification |

### 1.5 Diagram — logical and physical power tailgate topology

```mermaid
flowchart TD
  HMI["HMI, key fob and HPC comfort command"] -->|"CAN FD with SecOC and E2E"| GW["ZCU-RR gateway"]
  KICK["ECU-BD-KICK gesture auth"] -->|"LIN and CAN FD"| AUTH["Kick and proximity gate"]
  PEPS["ECU-BD-PEPS and ECU-BD-BCM"] -->|"AuthStatus and LockPolicy"| AUTH
  AUTH --> DRV["SWC-PTG-DRIVE"]
  GW --> PINCH["SWC-PTG-PINCH"]
  GW --> HEIGHT["SWC-PTG-HEIGHT-DIAG"]
  SRS["ECU-CH-SRS and ECU-BD-BCM crash inhibit"] -->|"CAN FD independent E2E"| DRV
  PINCH -->|"Pause or reverse request"| DRV
  HEIGHT -->|"Height stop and end-stop learn"| DRV
  DRV --> HB["H-bridge motor driver, eFuse and power latch"]
  SENS["Pinch strip, Hall, motor current and latch switch"] --> PINCH
  SENS --> HEIGHT
  HB --> MOTOR["Tailgate lift motor and latch"]
  PINCH --> DEM["Dem and Dcm"]
  HEIGHT --> DEM
  WDG["SBC independent watchdog"] --> HB
  DEM --> TEST["Authorised tester via DoIP or UDSonLIN"]
```

Traces: `REQ-PTG-FN-001`..`003`, `REQ-BD-FN-002`, `REQ-BD-SF-002`.

### 1.6 Diagram — power/signal path and shunt-free force estimation

```mermaid
flowchart LR
  subgraph CMD["Authenticated command path"]
    REQ["TailgateCmd and KickAuth"] --> CHK["SecOC and E2EXf check"]
    CHK --> ARB["Close arbiter and height limit"]
  end
  subgraph PINCH["Pinch detection path"]
    STRIP["Pinch strip force <= 50 N zone"] --> FUSE["Zone-aware force fusion"]
    CURR["Motor current and Hall in bottom zone <= 150 N"] --> FUSE
    FUSE --> PAUSE["Pause or reverse within FHTI"]
  end
  subgraph HW["Independent hardware path"]
    CMP["eFuse overcurrent comparator"] --> CUT["Hardware H-bridge cut-off"]
    WDG["SBC watchdog"] --> CUT
  end
  ARB --> DRV["Dual-inverted H-bridge"]
  PAUSE --> DRV
  CUT --> DRV
  DRV --> M["Lift motor and power latch"]
  M --> FB["Current Hall strip and latch feedback"]
  FB --> FUSE
  FB --> CMP
  PAUSE --> DEM["Dem event and snapshot"]
```

Traces: `REQ-PTG-SF-001`..`003`, `REQ-BD-SF-004`, QC/T 1210-2024 4.2.4 [Ref 10].

---

## 2. Use-Case Catalogue (6 `UC-PTG-*`)

All ASIL tags, FHTI budgets and motor currents are *(illustrative)* / *(assumption)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-PTG-01` | Power close with pinch-strip and bottom-zone protection | Authenticated close; 9–16 V, −30 °C to 80 °C | `SWC-PTG-PINCH`, `SWC-PTG-DRIVE` | ASIL-B / ASIL-A pending HARA (G-03) | Pause or reverse before pinch force >50 N in strip zone or >150 N in bottom zone | `UC-BD-02`, `REQ-BD-FN-002`, [Ref 10] |
| `UC-PTG-02` | Hands-free kick-open with proximity gate | Valid `KickGesture` from `ECU-BD-KICK` + key proximity auth | `SWC-PTG-HEIGHT-DIAG`, `SWC-PTG-DRIVE` | QM / security P1 | Open only on authenticated gesture; false-positive gesture rejected and logged | `REQ-BD-SE-004`, `B2224` |
| `UC-PTG-03` | Programmable height memory and end-stop learn | Authorised EOL/service tester; `0x27`/`0x29` + `0x31` | `SWC-PTG-HEIGHT-DIAG` | QM / P1 | Height stops learned and checksummed in NVM; invalid NVM falls back to full open with active pinch supervision | `REQ-BD-DI-004`, `REQ-BD-CF-004` |
| `UC-PTG-04` | Motor stall, short circuit and power-latch fault | Overcurrent, Hall no-progress or latch contradiction | `SWC-PTG-DRIVE` | ASIL-B *(illustrative)* | Hardware cut-off <=20 ms *(assumption)*, Dem snapshot, latch state reported to `ECU-BD-BCM` | `REQ-BD-SF-004`, `REQ-BD-EN-003`, `B2211` |
| `UC-PTG-05` | Crash unlock and cold-crank shed | E2E-valid crash signal or `ShedCommand` | `SWC-PTG-DRIVE`, `SWC-PTG-PINCH` | ASIL-B *(illustrative)* | All closing motion inhibited, latch released on crash, motion inhibited during crank dip | `UC-BD-10`, `UC-BD-11`, `REQ-BD-FN-004`, `REQ-BD-EN-004` |
| `UC-PTG-06` | Diagnostics, calibration and signed update | Authorised tester via DoIP/CAN FD or UDSonLIN | `SWC-PTG-HEIGHT-DIAG`, all SWCs | QM / ASIL-B / security P1 | `0x22`/`0x2E`/`0x31`/`0x19`/`0x14`; UN R156 A/B rollback preserves height memory and pinch thresholds | `UC-BD-12`, `REQ-BD-DI-001`..`004`, `REQ-BD-SE-003` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-PTG-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*` and `REQ-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PTG-FN-001` | SYS.1 | During power closing the tailgate shall pause or reverse before pinch force exceeds 50 N in the pinch-strip zone and 150 N in the bottom zone *[normative QC/T 1210-2024 para 4.2.4]*, and shall discriminate road bumps from pinch over 9–16 V and −30 °C to 80 °C *[normative 4.1.1]*; FMVSS No. 118 does **not** apply to liftgates [Ref 10, Ref 11]. | Prevent crushing/entrapment under the applicable tailgate standard. | ASIL-B *(illustrative; G-03 HARA pending)* / P0 | `REQ-BD-FN-002`, `REQ-BODY-SYS-027`, `REQ-BD-CF-003`, QC/T 1210-2024 4.1–4.2.4 [Ref 10], NHTSA interpretation [Ref 11] | Pinch-strip and bottom-zone force bench + road-bump rig | `UC-PTG-01` |
| `REQ-PTG-FN-002` | SWE.1 | Hands-free opening shall require a valid `KickAuth` from `ECU-BD-KICK` plus proximity authorisation from `ECU-BD-PEPS`/`ECU-BD-BCM`, and shall reject unauthenticated or duplicated gestures with a security event. | Prevent unintended tailgate opening and relay/gesture spoofing. | QM / security P1 | `REQ-BD-SE-004`, `REQ-BD-IF-001`, `REQ-BODY-SYS-028` | HIL gesture/proximity matrix and spoof injection | `UC-PTG-02` |
| `REQ-PTG-FN-003` | SWE.1 | On E2E-valid crash inhibit the ECU shall stop closing, release the power latch and report latch state to `ECU-BD-BCM`; on `ShedCommand` it shall inhibit motion while retaining pinch monitoring. | Post-crash escape and crank load protection. | ASIL-B *(illustrative)* / P0 | `REQ-BD-FN-004`, `REQ-BD-EN-004`, FMVSS 206 latch context [Ref 11] | Crash and crank-profile HIL plus latch state trace | `UC-PTG-05` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PTG-PT-001` | SYS.2 | Pinch detection-to-pause/reversal FHTI shall be <=100 ms and independent H-bridge hardware cut-off <=20 ms *(assumption)*, entirely within the `ZCU-RR` I/O island with no dependence on `HPC-CENTRAL` or Ethernet. | Bound force growth before 50 N strip / 150 N bottom limits. | ASIL-B *(illustrative)* / P0 | `REQ-BD-PT-001`, `REQ-BD-SF-002` [Ref 10] | High-speed strip/current/Hall trace and HIL latency injection | `UC-PTG-01` |
| `REQ-PTG-PT-002` | SWE.2 | `SWC-PTG-PINCH` shall run in a 2 ms cyclic task, `SWC-PTG-DRIVE` in a 5 ms task and `SWC-PTG-HEIGHT-DIAG` in a 20 ms task with WCET <=30 % of each period *(illustrative)*; LIN 2.2A responders run at 19.2 kbit/s typical within 1–20 kbit/s [Ref 6, Ref 7]. | Deterministic isolation of pinch safety loop. | ASIL-B *(illustrative)* / P0 | `REQ-BD-PT-003`, `REQ-BD-SF-003` | WCET measurement on target and LIN schedule audit | `UC-PTG-01`, `UC-PTG-02` |
| `REQ-PTG-PT-003` | NFR | Tailgate-attributable parked current shall target <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V with kick/wake duty budgeted separately *(assumption)*; verify with LV 124 E-19 after 2 h soak [Ref 14, D4 web-evidence G-01](../web-evidence/04-body-comfort-lighting.md). | Replace superseded mA-class parked-current targets. | QM / P2 | `REQ-BD-PT-004`, `REQ-BD-EN-002`, G-01 | E-19 closed-circuit bench measurement over 2 h soak | `UC-PTG-02`, `UC-PTG-06` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PTG-SF-001` | SYS.1 | Safety Goal: prevent tailgate pinch/trap injury and unintended drop under single-point faults; ASIL-B is the catalogue allocation pending OEM HARA, with published window HARA at ASIL A as a comparison point (G-03) [Ref 15, Ref 16]. | Concept-phase safety goal from severity, exposure and controllability. | ASIL-B *(illustrative; HARA pending)* / P0 | `REQ-BD-SF-001`, `REQ-BODY-SYS-027`, `HAZ-BD-001` | HARA, FTA, FMEDA sign-off | `UC-PTG-01`, `UC-PTG-04` |
| `REQ-PTG-SF-002` | SYS.2 | TSR: dual-channel plausibility of pinch-strip force and motor-current/Hall bottom-zone estimation shall trigger pause/reversal and H-bridge cut-off within FHTI <=100 ms *(assumption)*; safe state = motor off / latch held in known state; ASIL-B runnables partitioned from QM height/kick comfort runnables per ISO 26262-9 [Ref 16]. | Independent detection prevents single-channel stuck-at hazard and FFI violation. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-002`, `REQ-BD-SF-003`, [Ref 16] | Fault injection on strip, current and Hall channels | `UC-PTG-01` |
| `REQ-PTG-SF-003` | HWE | Hardware safety mechanism: eFuse overcurrent comparator, independent SBC watchdog, hardware H-bridge cut-off and dual-inverted direction enables shall act without MCU software intervention on short circuit or stall *(threshold illustrative)*. | Cover latent software faults and motor stall fire risk. | ASIL-B *(illustrative)* / P0 | `REQ-BD-SF-004`, `REQ-BODY-SYS-023`, [Ref 10] | Bench short circuit, stall and watchdog kick-out test | `UC-PTG-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PTG-SE-001` | SYS.2 | CAN FD `TailgateCmd`, `KickAuth` and `CrashInhibitClose` I-PDUs shall be protected by SecOC MAC and freshness value through PduR/CSM; replay, MAC mismatch or freshness rollback shall be rejected and logged [Ref 3]. | Prevent forged open/close and gesture replay. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-004` | SecOC negative test with replayed and truncated MAC | `UC-PTG-01`, `UC-PTG-02` |
| `REQ-PTG-SE-002` | SWE.1 | Protected diagnostic writes to pinch-strip thresholds, bottom-zone limits, height stops and eFuse curves shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM-backed storage with anti-rollback counter [Ref 5, Ref 17]. | Block unauthorised weakening of anti-pinch calibration. | Security P0 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS authentication bypass and signed-rollback test | `UC-PTG-03`, `UC-PTG-06` |
| `REQ-PTG-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation, LIN NAD spoofing and SOME/IP service offers; security events shall be forwarded to `ECU-SY-SEC` without exposing key material. | Bound diagnostic and service attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Fuzz test on DoIP, SOME/IP-SD, LIN NAD and kick frames | `UC-PTG-02`, `UC-PTG-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PTG-DI-001` | SYS.2 | The ECU shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP/CAN FD with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* and UDSonLIN `0x3C`/`0x3D` for kick/latch responders [Ref 5, Ref 6]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002` | UDS conformance and UDSonLIN multi-frame test | `UC-PTG-06` |
| `REQ-PTG-DI-002` | SWE.1 | On any pinch pause/reversal, stall or latch fault the ECU shall store a DTC snapshot of battery voltage, ambient/junction temperature, strip force, bottom-zone current estimate, Hall position and nuisance-reversal counter *(illustrative)*. | Field root cause and anti-pinch performance traceability. | ASIL-B *(illustrative)* / P1 | `REQ-BD-DI-003`, `REQ-BODY-SYS-021` | Fault injection plus `0x19` snapshot readback | `UC-PTG-01`, `UC-PTG-04` |
| `REQ-PTG-DI-003` | SWE.3 | `0x31` RoutineControl shall cover pinch-strip calibration, bottom-zone force learn, height-memory end-stop learn and eFuse self-test, storing pass/fail and checksum in NVM; unsafe routines are inhibited while motion is active *(illustrative)* [Ref 5]. | Traceable EOL and service calibration. | ASIL-B *(illustrative)* / P1 | `REQ-BD-DI-004`, [Ref 5] | EOL HIL plus motion-inhibit test | `UC-PTG-03`, `UC-PTG-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PTG-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent kick, height-memory and pinch-strip channels at a configuration gate; invalid CRC defaults to full-open target with anti-pinch active and hands-free disabled. | One binary family with deterministic safe fallback. | QM / ASIL-B *(illustrative)* / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-004` | Variant matrix HIL and NVM CRC corruption test | `UC-PTG-02`, `UC-PTG-03` |
| `REQ-PTG-CF-002` | SWE.2 | LDF, NAD tables, height end-stops and eFuse trip curves shall be variant-generated with CRC-protected calibration sets and bound to wire gauge and I2t curve (G-09) [Ref 6, Ref 7, Ref 10]. | Avoid frame collision and wire damage. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004`, G-09 | LDF static audit and eFuse I2t bench trace | `UC-PTG-03` |
| `REQ-PTG-CF-003` | SWE.2 | Market coding shall select QC/T 1210-2024 tailgate limits (<=50 N strip, <=150 N bottom) and regional latch/kick policy by data without modifying safety mechanism source code; FMVSS No. 118 shall **not** be claimed as a liftgate conformance basis [Ref 10, Ref 11]. | Correct regulatory basis by configuration. | ASIL-B *(illustrative)* / P1 | `REQ-BD-CF-003`, G-04 | Market-coding regulatory bench and document audit | `UC-PTG-01` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PTG-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, `E2EXf` via RTE [Ref 2] and SecOC MAC + freshness on `TailgateCmd` and `KickAuth` [Ref 3]; `CrashInhibitClose` carries independent E2E and top priority. | Interoperable, tamper-evident zone commands. | ASIL-B *(illustrative)* / P0 | `REQ-BD-IF-001`, `REQ-BD-IF-004` | Bus trace with CRC/counter/MAC fault injection | `UC-PTG-01`, `UC-PTG-05` |
| `REQ-PTG-IF-002` | SWE.2 | LIN kick and latch responder frames shall use 1–8 data bytes with PID parity and enhanced checksum; diagnostic `0x3C`/`0x3D` uses classic checksum; safety-relevant latch/pinch-strip frames add a payload counter *(illustrative)* [Ref 6, Ref 7]. | Detect stale or corrupted local sensor data. | ASIL-B *(illustrative)* / P1 | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter injection | `UC-PTG-02`, `UC-PTG-06` |
| `REQ-PTG-IF-003` | SWE.1 | `TailgateStatus`, `LatchState`, `PinchReversalCount` and `TailgatePosition` over CAN FD / SOME-IP shall publish position in mm with explicit invalid/stale flags and a 100 ms *(illustrative)* heartbeat; loss of heartbeat shall never assert a new close command. | Closed-loop status without stale-command hazards. | ASIL-B *(illustrative)* / P1 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Gateway SiL heartbeat-loss test | `UC-PTG-01`, `UC-PTG-05` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-PTG-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 supply code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start and load dump test A or B per vehicle electrical architecture; 24 V `VAR-CVAN-001` uses code E 10–32 V [Ref 13]. Anti-pinch function shall remain operative over 9–16 V and −30 °C to 80 °C *[normative]* [Ref 10]. | Electrical stress survival with anti-pinch available in specified range. | ASIL-B *(illustrative)* / P0 | `REQ-BD-EN-001`, `REQ-BD-EN-004`, [Ref 10, Ref 13] | ISO 16750-2 bench plus cold/hot pinch test | `UC-PTG-01`, `UC-PTG-04` |
| `REQ-PTG-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 14]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 13]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC test reports | `UC-PTG-04` |
| `REQ-PTG-EN-003` | HWE | H-bridge and eFuse channels shall derate on junction-temperature rise and cut back before thermal shutdown *(derate 110 °C / cut-off 125 °C illustrative)*; outputs shall survive LV 124 E-22 3× nominal for 30 min at `Tmax` where applicable [Ref 14, G-09]. | Prevent motor/driver thermal damage and loss of reversal capability. | ASIL-B *(illustrative)* / P1 | `REQ-BD-EN-003`, `REQ-BD-SF-004`, G-09 | Thermal chamber load test and eFuse trip measurement | `UC-PTG-04` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

Development levels follow [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) (ASPICE 4.1 mapping). Every development artefact carries `**Status**: Approved` before its paired test plan executes; each `**Implements**:` directive names a requirement or development artefact from the preceding level.

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-PTG-001` | D4 power-tailgate intent: QC/T 1210-2024 strip/bottom anti-pinch, authenticated hands-free, height memory, safe latch across `VAR-*` | `ATP-PTG-001` (Acceptance Test Plan) | Vehicle-level regulatory and customer acceptance | `REQ-PTG-FN-001`..`003`, `REQ-BD-SF-001` | **Status**: Approved |
| `SYS.1` | `SYS1-PTG-001` | Vehicle functional and safety goals: <=50 N strip / <=150 N bottom [Ref 10], FMVSS 118 exclusion [Ref 11], FMVSS 206 latch, HARA ASIL A vs B (G-03) | `ATP-PTG-002` (Vehicle Acceptance) | Force-bench witness, bump discrimination and HARA sign-off | `REQ-PTG-FN-001`, `REQ-PTG-SF-001`, `HAZ-BD-001` | **Status**: Approved |
| `SYS.2` | `SYS2-PTG-001` | Allocation to `ZCU-RR` I/O island (G2 + G1), CAN FD + LIN, TSR dual-channel plausibility, FHTI <=100 ms *(assumption)*, SecOC/E2EXf | `STP-PTG-001` (System Test Plan) | HIL FHTI, strip/bottom force bench, crank dip and crash inhibit | `REQ-PTG-PT-001`, `REQ-PTG-SF-002`, `REQ-PTG-IF-001` | **Status**: Approved |
| `HWE` | `HWE-PTG-001` | H-bridge, eFuse comparator, strip/current/Hall sensing, power latch feedback, SBC watchdog and hardware cut-off | `STP-PTG-002` (Hardware Integration Test) | Bench stall, short circuit, E-19/E-22, thermal derate and cut-off timing | `REQ-PTG-EN-001`..`003`, `REQ-PTG-SF-003` | **Status**: Approved |
| `SWE.1` | `SWE1-PTG-001` | Software safety and security requirements: zone-aware pinch fusion, dual-inverted enables, E2E checks, kick auth, FFI, Dem reporting | `ITP-PTG-001` (Software Integration Test Plan) | SiL/vECU sensor-fault, E2E, SecOC and diagnostic verification | `REQ-PTG-FN-002`, `REQ-PTG-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-PTG-001` | AUTOSAR CP R24-11 SWC partitioning, RTE/VFB ports, 2/5/20 ms runnable scheduling, BSW Com/PduR/SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1..5] | `ITP-PTG-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-PTG-PT-002`, `REQ-PTG-DI-001`, `REQ-PTG-CF-002` | **Status**: Approved |
| `SWE.3` | `SWE3-PTG-001` | Module/detailed design: per-SWC state machines, bump-vs-pinch filter, strip/bottom zone predicates, bounded loops and error codes | `UTP-PTG-001` (Unit Test Plan) | Unit boundary, sensor fault injection, state coverage, WCET | `REQ-PTG-DI-002`, `REQ-PTG-CF-003`, `REQ-PTG-IF-002` | **Status**: Approved |
| `SWE.4` | `SWE4-PTG-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted direction word, explicit init, Dem call | `UTP-PTG-002` (Unit Verification Report) | Static analysis, MC/DC on safety guards, object-code and compiler check | `REQ-PTG-SF-002`, `REQ-PTG-SE-002` | **Status**: Approved |

### 4.2 Paired test plan matrix and `**Implements**:` directives

| Test level | Test plan ID | Paired development artefact | `**Implements**:` target | Entry gate | Exit criterion *(illustrative)* |
|---|---|---|---|---|---|
| Acceptance | `ATP-PTG-001`..`002` | `DOM-PTG-001`, `SYS1-PTG-001` | `REQ-PTG-FN-001`..`003`, `REQ-PTG-SF-001` | `**Status**: Approved` on `SYS.1` | All `UC-PTG-01`..`06` pass; strip <=50 N and bottom <=150 N witnessed; FMVSS 206 latch verified |
| System | `STP-PTG-001`..`002` | `SYS2-PTG-001`, `HWE-PTG-001` | **Implements**: `SYS2-PTG-001`, `HWE-PTG-001` | `**Status**: Approved` on `HWE` | HIL FHTI, crash inhibit, E-19/E-22 and thermal cut-off pass |
| Integration | `ITP-PTG-001`..`002` | `SWE1-PTG-001`, `SWE2-PTG-001` | **Implements**: `SWE1-PTG-001`, `SWE2-PTG-001` | `**Status**: Approved` on `SWE.2` | E2E/SecOC, UDS/UDSonLIN, kick-auth gate and height learn pass |
| Unit | `UTP-PTG-001`..`002` | `SWE3-PTG-001`, `SWE4-PTG-001` | **Implements**: `SWE3-PTG-001`, `SWE4-PTG-001` | `**Status**: Approved` on `SWE.3` | MISRA/CERT static analysis clean; branch coverage on pinch guards; WCET within budget |

`SWE1-PTG-001` **Implements**: `SYS2-PTG-001`; `SWE2-PTG-001` **Implements**: `SWE1-PTG-001`; `SWE3-PTG-001` **Implements**: `SWE2-PTG-001`; `SWE4-PTG-001` **Implements**: `SWE3-PTG-001`. **Status**: Approved *(pending OEM HARA, TARA and pinch-bench calibration sign-off)*.

### 4.3 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-PTG-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-PTG-001`/`002`, `HAZ-BD-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-PTG-001`, `STP-PTG-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-PTG-001` | HARA / FTA / FMEA for tailgate anti-pinch, drop and latch | Feeds `SYS1-PTG-001` Safety Goal and `SYS2-PTG-001` TSR | ISO 26262 safety review | **Status**: Approved |
| `ARCH-PTG-001`, `ITP-PTG-001`/`002` | Software architectural design + integration test specs | Implements `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-PTG-001`, `UTP-PTG-001`/`002` | Module design + unit test specs | Implements `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-PTG-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.4 Diagram — kick-auth, pinch pause/reversal and latch sequence

```mermaid
sequenceDiagram
  participant "ECU-BD-KICK" as KICK
  participant "SWC-PTG-HEIGHT-DIAG" as HEIGHT
  participant "SWC-PTG-PINCH" as PINCH
  participant "SWC-PTG-DRIVE" as DRV
  participant "H-bridge and strip" as HW
  participant "Dem and Dcm" as DEM
  KICK->>HEIGHT: "KickAuth plus proximity authorised"
  HEIGHT->>DRV: "TailgateCmd close to height memory with SecOC and E2E"
  DRV->>HW: "Dual-inverted close enable"
  HW-->>PINCH: "Pinch strip force and bottom-zone current estimate"
  PINCH->>DRV: "Strip > 50 N or bottom > 150 N, pause or reverse"
  DRV->>HW: "Cut-off and reverse or pause"
  DRV->>DEM: "Dem pinch event with voltage current strip snapshot"
  DRV-->>HEIGHT: "TailgatePosition and LatchState confirmed"
```

Traces: `REQ-PTG-FN-001`, `REQ-PTG-PT-001`, `REQ-PTG-DI-002`, [Ref 10].

---

## 5. Per-SWC Design (3 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | Primary ASIL *(illustrative)* | Core responsibility |
|---|---|---|---|
| `SWC-PTG-PINCH` | `SWC-BD-PTG-PINCH` | ASIL-B | Zone-aware pinch-strip (<=50 N) and bottom-zone (<=150 N) detection, bump rejection, pause/reversal |
| `SWC-PTG-DRIVE` | `SWC-BD-PTG-DRIVE` | ASIL-B | H-bridge motor and power latch drive, dual-inverted enables, stall/thermal/hardware cut-off |
| `SWC-PTG-HEIGHT-DIAG` | `SWC-BD-PTG-HEIGHT` + `SWC-BD-DIAG` | QM / ASIL-B | Height memory and end-stop learn, kick/proximity gate, UDS/UDSonLIN diagnostics |

### 5.1 `SWC-PTG-PINCH` — Zone-Aware Anti-Pinch Detector

**Responsibility.** Fuse pinch-strip force for the strip zone and motor-current/Hall force estimation for the bottom zone, enforcing QC/T 1210-2024 para 4.2.4 (<=50 N strip, <=150 N bottom, pause or reverse) while rejecting road bumps over 9–16 V and −30 °C to 80 °C [Ref 10, Ref 12]; command immediate pause/reversal within FHTI.

**Implements**: `SWE1-PTG-001`, `REQ-PTG-FN-001`, `REQ-PTG-SF-002`. **Status**: Approved.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  STRIP["Pinch strip force sensor"] --> ZONE["Zone classifier strip vs bottom"]
  CURR["Motor current and Hall velocity"] --> EST["Bottom-zone force estimator"]
  BUMP["Road-bump and acceleration model"] --> FUSE["Bump-vs-pinch fusion"]
  CFG["NVM pinch thresholds and voltage temperature compensation"] --> FUSE
  ZONE --> FUSE
  EST --> FUSE
  FUSE --> ACT["Pause or reversal decision"]
  ACT --> DRV["SWC-PTG-DRIVE"]
  ACT --> DEM["Dem pinch event"]
  WDG["SBC watchdog"] --> ACT
```

Traces: `REQ-PTG-FN-001`, `REQ-PTG-SF-002`, `REQ-PTG-CF-003`, [Ref 10, Ref 12].

#### 5.1.2 Decision flowchart

```mermaid
flowchart TD
  START["2 ms pinch runnable entry"] --> CFG["Variant and NVM CRC valid"]
  CFG -->|"No"| SAFE["Inhibit close, allow open only, Dem"]
  CFG -->|"Yes"| ZONE["Closing motion active"]
  ZONE -->|"No"| MON["Monitor strip and current plausibility"]
  ZONE -->|"Yes"| BUMP["Bump signature vs pinch signature"]
  BUMP -->|"Bump only"| MON
  BUMP -->|"Strip zone force above 50 N"| REV["Pause or reverse immediately"]
  BUMP -->|"Bottom zone force above 150 N"| REV
  MON --> PL["Sensor plausibility fault"]
  PL -->|"Yes"| SAFE2["Motor off and Dem sensor fault"]
  PL -->|"No"| OUT["Publish PinchStatus"]
  REV --> DEM["Dem event with zone and force snapshot"]
  SAFE --> DEM
  SAFE2 --> DEM
```

Traces: `REQ-PTG-FN-001`, `REQ-PTG-DI-002`; thresholds normative per [Ref 10], debounce *(illustrative)*.

#### 5.1.3 Interaction sequence (strip-zone pinch pause and reversal)

```mermaid
sequenceDiagram
  participant "SWC-PTG-DRIVE" as DRV
  participant "SWC-PTG-PINCH" as PINCH
  participant "Strip and motor sensors" as SENS
  participant "H-bridge" as HB
  participant "Dem" as DEM
  DRV->>PINCH: "Closing active in strip zone"
  SENS-->>PINCH: "Strip force rising toward 50 N"
  PINCH->>HB: "Pause and cut-off within FHTI"
  PINCH->>DRV: "Reversal request with dual-inverted word"
  DRV->>HB: "Reverse enable and PWM"
  HB-->>SENS: "Force decreasing as gate opens"
  PINCH->>DEM: "Dem strip-zone pinch event with snapshot"
  PINCH-->>DRV: "Compliant pause or reversal confirmed"
```

Traces: `REQ-PTG-PT-001`, `REQ-PTG-SF-002`, `REQ-PTG-FN-001`.

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "PINCH_IDLE" as IDLE
  state "MONITOR_CLOSE" as MON
  state "BUMP_REJECT" as BUMP
  state "PAUSE_HOLD" as PAUSE
  state "REVERSING" as REV
  state "SENSOR_FAULT" as FAULT
  state "SAFE_OPEN" as OPEN
  [*] --> IDLE
  IDLE --> MON: "Close command valid"
  MON --> BUMP: "Bump signature classified"
  BUMP --> MON: "Close motion resumed"
  MON --> PAUSE: "Zone force threshold exceeded"
  PAUSE --> REV: "Obstacle still present or operator retry"
  PAUSE --> MON: "Obstacle cleared and confirmed retry"
  REV --> OPEN: "Gate at safe open position"
  OPEN --> IDLE: "Reset and command cleared"
  MON --> FAULT: "Strip or current channel invalid"
  FAULT --> IDLE: "Fault cleared and relearned"
```

Traces: `REQ-PTG-FN-001`, `REQ-PTG-SF-002`.

#### 5.1.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Pinch-strip force, motor current and derivative, Hall velocity/position, chassis acceleration, NVM zone thresholds, temperature/voltage compensation. |
| **Outputs** | `PinchPauseReq`, `PinchReversalReq`, `HBridgeCutOffReq`, `PinchStatus`, `NuisanceReversalCount`, `Dem` events. |
| **Scheduling** | 2 ms cyclic runnable in ASIL-B partition; hardware comparator independently cuts motor current; WCET <=30 % of period *(illustrative)* [Ref 15, Ref 16]. |
| **Calibration** | Strip <=50 N and bottom <=150 N predicates *[normative]*, bump filter window, temperature/ageing compensation, reversal travel *(illustrative)* to be calibrated against force-bench traces across 9–16 V and −30 °C to 80 °C [Ref 10, Ref 12]. |
| **Failure modes / DTC / UDS** | Strip-zone pinch `B2211-01` *(illustrative)*; bottom-zone pinch `B2211-02` *(illustrative)*; strip open/short `B2211-03` *(illustrative)*; reversal timeout `B2211-04` *(illustrative)*; read via `0x19`, clear via `0x14`, pinch learn via `0x31` [Ref 5]. |

---

### 5.2 `SWC-PTG-DRIVE` — H-Bridge, Power Latch and Hardware Cut-Off

**Responsibility.** Convert validated open/close/reversal requests into dual-inverted H-bridge direction enables, supervise the power latch and enforce crash inhibit, stall cut-off and hardware comparator cut-off independent of MCU software [Ref 10, Ref 13].

**Implements**: `SWE1-PTG-001`, `REQ-PTG-FN-003`, `REQ-PTG-SF-003`. **Status**: Approved.

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  CMD["TailgateCmd and ReversalReq"] --> E2E["RTE E2EXf and SecOC check"]
  CRASH["CrashInhibitClose and ShedCommand"] --> ARB["Drive and latch arbiter"]
  E2E --> ARB
  ARB --> DIR["Dual-inverted direction and latch enable"]
  SUP["eFuse comparator and thermal sense"] --> DIR
  DIR --> HB["H-bridge pre-driver and latch release"]
  HB --> M["Lift motor and power latch"]
  SBC["SBC independent watchdog"] --> CUT["Hardware cut-off gate"]
  CUT --> HB
  ARB --> DEM["Dem stall and latch fault reporting"]
```

Traces: `REQ-PTG-FN-003`, `REQ-PTG-SF-003`, `REQ-PTG-EN-003`.

#### 5.2.2 Decision flowchart

```mermaid
flowchart TD
  START["5 ms drive runnable entry"] --> CFG["Variant and NVM CRC valid"]
  CFG -->|"No"| SAFE["All H-bridge enables off and Dem"]
  CFG -->|"Yes"| E2E["E2E CRC counter Data-ID and SecOC OK"]
  E2E -->|"No"| HOLD["Motor off, hold latch, Dem"]
  E2E -->|"Yes"| INH["Crash inhibit or shed active"]
  INH -->|"Yes"| STOP["Inhibit close, release latch on crash"]
  INH -->|"No"| REV["Pinch pause or reversal active"]
  REV -->|"Yes"| OPEN["Cut or reverse until safe position"]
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

Traces: `REQ-PTG-FN-003`, `REQ-PTG-SF-003`, `REQ-PTG-EN-003`; stall timeout *(illustrative)*.

#### 5.2.3 Interaction sequence (crash latch release and hardware stall cut-off)

```mermaid
sequenceDiagram
  participant "ECU-CH-SRS" as SRS
  participant "SWC-PTG-DRIVE" as DRV
  participant "eFuse and SBC" as HW
  participant "H-bridge and latch" as HB
  participant "Dem" as DEM
  SRS->>DRV: "CrashUnlockReq and CrashInhibitClose with E2E"
  DRV->>HB: "Clear close enable and release power latch"
  DRV->>HB: "Dual-inverted close word invalid"
  HW-->>DRV: "Overcurrent comparator trip"
  HW->>HB: "Hardware cut-off without MCU intervention"
  DRV->>DEM: "Dem stall and overcurrent snapshot"
```

Traces: `REQ-BD-FN-004`, `REQ-PTG-SF-003`, `REQ-PTG-EN-003`, FMVSS 206 [Ref 11].

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "MOTOR_OFF" as OFF
  state "CLOSING" as CLOSE
  state "OPENING" as OPEN
  state "PAUSED" as PAUSE
  state "REVERSING" as REV
  state "STALL_LATCH" as STALL
  state "EFUSE_TRIP" as TRIP
  state "CRASH_INHIBIT" as CRASH
  [*] --> OFF
  OFF --> CLOSE: "E2E OK and close command"
  OFF --> OPEN: "E2E OK and open command"
  CLOSE --> PAUSE: "PinchPauseReq"
  PAUSE --> REV: "Obstacle persists or retry"
  PAUSE --> CLOSE: "Obstacle cleared and confirmed"
  REV --> OPEN: "Safe opening confirmed"
  OPEN --> OFF: "End-stop or height reached"
  CLOSE --> CRASH: "Valid crash or shed inhibit"
  OPEN --> CRASH: "Valid crash or shed inhibit"
  CRASH --> OFF: "Close enables cleared and latch released"
  CLOSE --> STALL: "Stall timeout and no Hall progress"
  CLOSE --> TRIP: "Hardware comparator trip"
  STALL --> OFF: "Fault cleared and calibrated retry"
  TRIP --> OFF: "Ignition cycle or UDS 0x14 clear"
```

Traces: `REQ-PTG-FN-003`, `REQ-PTG-SF-003`, `REQ-BD-EN-004`.

#### 5.2.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `TailgateCmd`, `PinchPauseReq`, `PinchReversalReq`, `CrashInhibitClose`, `ShedCommand`, current/temperature ADC, Hall and latch switch, NVM eFuse curves. |
| **Outputs** | H-bridge PWM and direction, power-latch drive, dual-inverted safety enable word, `DriveStatus`, `LatchState`, `Dem` events. |
| **Scheduling** | 5 ms cyclic runnable in ASIL-B partition; hardware comparator cut-off path <=20 ms *(assumption)*; WCET <=30 % of period *(illustrative)* [Ref 15, Ref 16]. |
| **Calibration** | H-bridge current limit, I2t wire curve, stall timeout 2 s *(illustrative)*, derate 110 °C / cut-off 125 °C *(illustrative)*; CRC-protected NVM by `VAR-*` [G-09]. |
| **Failure modes / DTC / UDS** | Motor stall `B2211-05` *(illustrative)*; short to ground `B2211-06` *(illustrative)*; overcurrent/thermal cut-back `B2211-07` *(illustrative)*; power latch contradiction `B2211-08` *(illustrative)*; E2E invalid `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, eFuse self-test via `0x31` [Ref 5, Ref 13]. |

---

### 5.3 `SWC-PTG-HEIGHT-DIAG` — Height Memory, Kick Gate and Diagnostics

**Responsibility.** Enforce authenticated hands-free/proximity gates, manage programmable height stops and end-stop learning, gateway UDS/UDSonLIN diagnostics and protect calibration behind `0x27`/`0x29` [Ref 5, Ref 6, Ref 10].

**Implements**: `SWE1-PTG-001`, `REQ-PTG-FN-002`, `REQ-PTG-DI-003`. **Status**: Approved.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  KICK["KickAuth from ECU-BD-KICK"] --> GATE["Gesture and proximity gate"]
  PEPS["Key proximity status"] --> GATE
  HEIGHT["Height preference from HMI and HPC"] --> POL["Height stop policy"]
  HALL["Hall end-stop and position"] --> POL
  NVM["NVM height stops and market code"] --> POL
  GATE --> DRV["SWC-PTG-DRIVE open request"]
  POL --> DRV
  DCM["Dcm UDS L5 to L7"] --> GW["Diagnostic gateway"]
  AUTH["0x27 SecurityAccess or 0x29 Authentication"] --> GW
  GW --> LIN["UDSonLIN 0x3C and 0x3D responders"]
  GW --> DEM["Dem and NVM calibration result"]
```

Traces: `REQ-PTG-FN-002`, `REQ-PTG-DI-001`, `REQ-PTG-SE-002`.

#### 5.3.2 Decision flowchart

```mermaid
flowchart TD
  START["20 ms height and diag runnable"] --> CRC["NVM end-stop and market CRC valid"]
  CRC -->|"No"| SAFE["Full-open target, hands-free off, Dem"]
  CRC -->|"Yes"| DIAG["UDS request pending"]
  DIAG -->|"Yes"| AUTH["0x27 or 0x29 passed for protected routine"]
  AUTH -->|"No"| NEG["UDS negative response and security event"]
  AUTH -->|"Yes"| RUN["Execute 0x31 pinch or height learn"]
  DIAG -->|"No"| KICK["KickAuth and proximity valid"]
  KICK -->|"Yes"| OPEN["Authorised open to height stop"]
  KICK -->|"No"| REJECT["Reject gesture, log false-positive counter"]
  RUN --> END["Publish TailgateStatus"]
  OPEN --> END
  REJECT --> END
  NEG --> END
  SAFE --> END
```

Traces: `REQ-PTG-FN-002`, `REQ-PTG-CF-001`, `REQ-PTG-SE-003`.

#### 5.3.3 Interaction sequence (authenticated height learn)

```mermaid
sequenceDiagram
  participant "Tester" as TST
  participant "Dcm on ZCU-RR" as DCM
  participant "SWC-PTG-HEIGHT-DIAG" as HEIGHT
  participant "SWC-PTG-DRIVE" as DRV
  participant "Hall and latch" as HW
  TST->>DCM: "UDS 0x27 or 0x29 authentication"
  DCM-->>TST: "Positive response"
  TST->>DCM: "UDS 0x31 height stop and pinch learn"
  DCM->>HEIGHT: "Gated routine request"
  HEIGHT->>DRV: "Slow teach motion with pinch active"
  HW-->>HEIGHT: "Hall end-stop and latch feedback"
  HEIGHT->>HEIGHT: "Compute height stop and CRC"
  HEIGHT-->>DCM: "Routine result and checksummed NVM write"
  TST->>DCM: "UDS 0x19 read pinch verification DTC"
```

Traces: `REQ-PTG-DI-002`, `REQ-PTG-DI-003`, `REQ-PTG-SE-002`.

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "HT_INIT" as INIT
  state "HT_READY" as READY
  state "HT_LEARN" as LEARN
  state "HT_INVALID" as INVALID
  state "DIAG_SESSION" as DIAG
  [*] --> INIT
  INIT --> READY: "Learned stops CRC valid"
  INIT --> INVALID: "NVM corrupt or absent"
  READY --> LEARN: "Authenticated UDS 0x31"
  LEARN --> READY: "Result checksummed in NVM"
  READY --> INVALID: "Hall or latch plausibility failure"
  INVALID --> LEARN: "Service relearn authorised"
  READY --> DIAG: "Diagnostic session active"
  DIAG --> READY: "S3Server timeout"
```

Traces: `REQ-PTG-CF-001`, `REQ-PTG-DI-003`.

#### 5.3.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `KickAuth`, proximity status, height preference, Hall pulses, latch state, NVM height/market tables, `Dcm` requests, auth status. |
| **Outputs** | Authorised open/close requests, `TailgatePosition` in mm, `LatchState`, UDSonLIN `0x3C` frames, `Dem` events, checksummed NVM. |
| **Scheduling** | 20 ms cyclic runnable in QM/ASIL-B partitioned task; UDS gateway in 10 ms diagnostic task; WCET <=30 % of period *(illustrative)* [Ref 1, Ref 5]. |
| **Calibration** | Height stop offsets, strip <=50 N / bottom <=150 N predicates *[normative]*, P2Server 50 ms / P2* 5000 ms / S3Server 5000 ms *(illustrative)*, NAD map [Ref 6, Ref 10]. |
| **Failure modes / DTC / UDS** | Hall end-stop drift `B2211-09` *(illustrative)*; NVM CRC `B2211-10` *(illustrative)*; false-positive kick `B2224-01` *(illustrative)*; LIN responder timeout `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, learn via `0x31` [Ref 5, Ref 6]. |

---

### 5.4 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init */
#define PTG_CLOSE_OK        UINT16_C(0xA55Cu)
#define PTG_CLOSE_INVERSE   UINT16_C(0x5AA3u)

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint8_t  e2e_state;
    uint8_t  secoc_state;
    uint8_t  pinch_detected;
} Ptg_CloseEnableType;

static Ptg_CloseEnableType g_ptg_close = {
    PTG_CLOSE_OK, PTG_CLOSE_INVERSE, 0u, 0u, 0u
};

uint8_t Ptg_IsCloseEnableValid(const Ptg_CloseEnableType *p)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == PTG_CLOSE_OK) &&
        (p->inverse == PTG_CLOSE_INVERSE) &&
        (p->e2e_state == 0u) && (p->secoc_state == 0u) &&
        (p->pinch_detected == 0u)) {
        ret = 1u;
    }
    return ret;
}
/* On any pinch, E2E or SecOC fault: invalidate the dual-inverted close word,
   pause or reverse, and call Dem_SetEventStatus. */
```

Traces: `REQ-PTG-SF-002`, `REQ-PTG-SF-003`, `REQ-PTG-SE-001`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Pinch-strip zone force >50 N | Strip force sensor | Pause or reverse immediately | `B2211-01` | `0x19`, `0x31` strip learn | `REQ-PTG-FN-001` |
| Bottom-zone force >150 N | Motor current/Hall force estimator | Pause or reverse immediately | `B2211-02` | `0x19`, `0x31` force learn | `REQ-PTG-FN-001` |
| Strip open/short or sensor fault | Channel plausibility and range check | Motor off, hands-free and express close inhibited | `B2211-03` | `0x19` snapshot, `0x22` sensor DID | `REQ-PTG-SF-002` |
| Motor stall / reversal timeout | Hall no-progress and stall timer | Hardware cut-off and latch-off | `B2211-04`, `B2211-05` | `0x19`, `0x14` | `REQ-PTG-SF-003` |
| Power latch contradiction or short | Latch switch vs command | Hold known latch state, report to `ECU-BD-BCM` | `B2211-08` | `0x19`, `0x22` latch DID | `REQ-PTG-FN-003` |
| Thermal overload or overcurrent | Junction model + eFuse comparator | PWM derate then hardware cut-off | `B2211-06`, `B2211-07` | `0x22` temperature DID | `REQ-PTG-EN-003` |
| NVM height/pinch CRC invalid | Double-buffer CRC compare | Full-open target, hands-free off, pinch active | `B2211-10` | `0x31` restore calibration | `REQ-PTG-CF-001` |
| SecOC replay / MAC mismatch | Freshness counter + MAC verify at PduR | Reject PDU, motor off, security event | `U0100` | `0x19`, `0x27` gate for writes | `REQ-PTG-SE-001` |

---

## Reality Cross-Check

- **FMVSS No. 118 exclusion (G-04, High).** The 01c D4 baseline cited FMVSS No. 118 alongside UN R21 for tailgate anti-pinch. NHTSA's legal interpretation explicitly states that **FMVSS No. 118 does not apply to power-operated liftgates** because S2 covers window, partition and roof-panel systems only; FMVSS No. 206 door locks and door retention components apply instead [Ref 11]. This dossier removes FMVSS 118 from `ECU-BD-PTG` conformance claims and uses QC/T 1210-2024 para 4.2.4 [Ref 10].
- **Normative vs illustrative numbers.** QC/T 1210-2024 paras 4.1–4.2.4 supply the tailgate anti-pinch limits (<=50 N strip, <=150 N bottom, pause or reverse), 9–16 V and −30 °C to 80 °C operating conditions, and the requirement to distinguish road bumps from pinch [Ref 10, Ref 12]. FHTI <=100 ms, <=20 ms hardware cut-off, 2/5/20 ms tasks, stall timeout, height stop tolerances and DTC hex values remain *(assumption)* / *(illustrative)*. UN R21 5.8.3 / FMVSS 118 100 N / 4–200 mm criteria apply to windows and roof panels, **not** to liftgates [Ref 8, Ref 9, Ref 10].
- **ASIL provisionality (G-03).** ASIL-B is the catalogue allocation pending OEM HARA; published power-window HARA literature yields ASIL A for "avoid unintended closing" with CRC + counter giving 99 % diagnostic coverage [Ref 15]. Performance regulations do not define ASIL classes; ISO 26262-9:2018 Clause 5.4.9 / Table 1 governs decomposition and coexistence criteria [Ref 16].
- **Logical function vs smart edge node (G-02, G-11).** Power liftgates commonly persist as edge ECUs with local motor drivers, pinch sensors and anti-pinch loops; only logic (height preference, latch policy) can fail over to a peer ZCU without duplicated power stages [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-02, G-11.
- **AUTOSAR CP mechanism precision.** E2EXf is invoked by the RTE over a QM black channel and the receiving SWC must evaluate the return code [Ref 2]; SecOC is at PduR with CSM and a Freshness Manager [Ref 3]; Dcm handles OSI layers 5–7 [Ref 5]. `0x27` is SecurityAccess (seed/key) and `0x29` is Authentication (certificate/PKI based) in ISO 14229-1:2026 [Ref 5].
- **Parked current (G-01), eFuse (G-09) and UDSonLIN gateway (G-10).** Superseded mA-class targets are replaced by <100 µA per 12 V ECU *(sourced OEM target)* measured with LV 124 E-19 after 2 h soak [Ref 14, G-01]. Every eFuse channel must be bound to wire gauge, inrush and I2t curve [G-09]. Where a door/tailgate DCU acts as commander to leaf responders, the ZCU routes DoIP/UDS to the DCU as diagnostic gateway [G-10].
- **Electrical, EMC, SOTIF and OTA scope.** ISO 16750-2:2023 explicitly excludes EMC [Ref 13]; LV 124 Part I is not an EMC standard [Ref 14]. ISO 21448:2022 SOTIF applies to sensor-based bump vs pinch inference *(assumption)* [Ref 18]. UN R156 01 series (in force 2026-06-04) governs signed A/B updates and anti-rollback of pinch/height calibration [Ref 17].
- **Open calibration ledger.** OEM HARA/ASIL sign-off; strip <=50 N / bottom <=150 N force-bench calibration over 9–16 V and −30 °C to 80 °C; bump filter and nuisance-reversal counter thresholds; µA sleep allocation and kick wake duty; eFuse I2t vs wire gauge; LDF/NAD map and hierarchical UDSonLIN gateway; production DID/RID/DTC numbers; 24 V supply-code qualification; FMVSS 206 latch validation.

---

## References

1. AUTOSAR. [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) and [classic platform overview](https://www.autosar.org/standards/classic-platform) (accessed 2026-12-26).
2. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_FO_PRS_E2EProtocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) (accessed 2026-12-26).
3. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
4. AUTOSAR. [AUTOSAR_CP_TR_Methodology R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_TR_Methodology.pdf) and [AUTOSAR_FO_EXP_SafetyOverview R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SafetyOverview.pdf) (accessed 2026-12-26).
5. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) and [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html) (accessed 2026-12-26).
6. LIN-CiA. [LIN 2.2A specification](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf); ISO. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) and [ISO 14229-7 sample (0x3C/0x3D, NAD)](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) (accessed 2026-12-26).
7. ISO. [ISO 17987-1 road vehicles — LIN](https://www.iso.org/standard/66365.html) (accessed 2026-12-26).
8. EUR-Lex. [UN Regulation No. 21, paragraph 5.8.3 auto-reversing requirements (windows and roof panels only)](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML?uri=CELEX:42008X0716%2801%29) (accessed 2026-12-26).
9. eCFR. [49 CFR 571.118 — FMVSS No. 118, S1/S5 (window, partition and roof panel systems)](https://www.ecfr.gov/current/title-49/section-571.118) (accessed 2026-12-26).
10. QC/T 1210-2024. [Anti-pinch system for automobile, paras 4.1–4.2.4 (9–16 V, −30 °C to 80 °C, tailgate <=50 N strip / <=150 N bottom, pause or reverse)](https://www.chinesestandard.net/PDF.aspx/QCT1210-2024) (accessed 2026-12-26).
11. NHTSA. [Legal interpretation: FMVSS No. 118 does not apply to power-operated liftgates; FMVSS No. 206 door locks and door retention applies](https://www.nhtsa.gov/interpretations/powerliftgate) (accessed 2026-12-26).
12. [QC/T 1210 draft technical text (anti-pinch scope includes window, sunroof, sliding door and tailgate systems; bump discrimination, 4.1.1)](http://222.190.96.178:8087/document/20211129/default/0cb11ab9bc76ca0eff7b8210acb81b57.pdf) (accessed 2026-12-26).
13. ISO. [ISO 16750-2:2023 — environmental conditions and testing, Part 2: Electrical loads](https://www.iso.org/standard/76119.html) (accessed 2026-12-26).
14. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t — Part I: Electrical requirements and tests (E-01..E-23)](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) and [low quiescent-current automotive design note SSZT115 (<100 µA per 12 V ECU target)](https://www.ti.com/lit/ta/sszt115/sszt115.pdf) (accessed 2026-12-26).
15. [ISO 26262 power-window anti-pinch case study (ASIL A for unintended closing, 99 % diagnostic coverage with CRC + counter)](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf) (accessed 2026-12-26).
16. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
17. UNECE. [UN Regulation No. 156, 01 series (software updates and SUMS, in force 2026-06-04)](https://unece.org/vehicles-standards/un-regulation-no-156-software-updates-and-software-update-management-system) (accessed 2026-12-26).
18. ISO. [ISO 21448:2022 — Road vehicles, safety of the intended functionality (SOTIF)](https://www.iso.org/standard/77490.html) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence reality cross-check](../web-evidence/04-body-comfort-lighting.md).

