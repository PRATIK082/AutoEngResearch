# ECU-BD-KICK ECU Package

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-kick.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-kick.md).

# ECU-BD-KICK — Kick Sensor / Power Trunk Access ECU: Deep Per-ECU V-Model Dossier

**Canonical ID:** `ECU-BD-KICK` · **Canonical name:** Kick Sensor / Power Trunk Access ECU · **Domain:** D4 — Body, Comfort & Lighting  
**Layer:** `01d` living engineering handbook · **Branch:** `research/complete-ecu-vcycle-and-architecture` · **Date:** 2026-12-26  
**Catalogue anchor:** `DERIVED`, hosted in `ZCU-RR`, `S32K3` SoC class, `LIN`, `QM`, placement `ZCU` ([canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5, row `ECU-BD-KICK`).  
**Baselines:** [SDV V-Model Deep Research Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 V-Model derivation](../domains/04-body-comfort-lighting.md) · [D4 web reality cross-check](../web-evidence/04-body-comfort-lighting.md) · [D4 01c architecture](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md).

**Evidence convention.** Every numeric value is tied to a cited URL in [References](#references) (all accessed 2026-12-26) or explicitly marked *(illustrative)* / *(assumption)*. `QM` is the catalogue allocation for the capacitive gesture sensor; authorisation failure denies a comfort convenience only, and UN R116 / UN R162 immobiliser approval stays with `ECU-BD-PEPS`. UN R116 paragraph 1.9 excludes radio transmission frequencies, so UWB distance bounding for kick-to-open is an ISO/SAE 21434 TARA countermeasure rather than a UN R116 radio approval [Ref 6, Ref 7]. DTC hex codes, LIN NADs, debounce timers and current thresholds are *(illustrative)* pending OEM calibration.

---

## 1. ECU Working Concept, Placement Gates and Envelope

### 1.1 Working concept

`ECU-BD-KICK` is a **logical ECU function**, not a discrete metal box: the bumper-mounted capacitive electrode pair (and, on premium variants, a short-range radar/ultrasonic companion) terminates at a low-power sensor front-end, while gesture classification, authorisation gating and wake arbitration execute in `ZCU-RR` alongside the tailgate power function `ECU-BD-PTG` [D4 domain derivation](../domains/04-body-comfort-lighting.md) §5.6 and [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. The function's only authority is to raise a qualified `KickGesture` + `WakeSource` request; the physical liftgate motion and pinch reversal remain in `ECU-BD-PTG`, which holds the ASIL-B *(illustrative)* anti-pinch loop [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2.

1. **Low-power always-on sensing.** A nano-IQ LDO and low-IQ capacitive/radar front-end keep the kick channel alive in `SLEEP_ARMED`; a changed electrode capacitance above a calibrated noise floor qualifies in analogue hardware before waking `ZCU-RR` via a LIN dominant wake pulse of 250 µs–5 ms or a dedicated KL30 wake line *(assumption)* [Ref 13].
2. **Gesture qualification.** `SWC-BD-KICK-DSP` samples the differential electrodes in a 5 ms cyclic task, applies temperature/drift baseline tracking, rejects rain film, road grit and car-wash spray by signature shape and dwell, and emits a `KickGesture` only when a horizontal foot sweep with a consistent approach arc is observed *(illustrative thresholds)*.
3. **Proximity and relay-resistance gate.** `SWC-BD-KICK-AUTH-GATE` requires a distance-bounded key localisation result from `ECU-BD-PEPS` (UWB DS-TWR with IEEE 802.15.4z STS / CIR integrity checks) plus a SecOC-authenticated, fresh `KeyAuthSta` over CAN FD before a kick can assert `TailgateOpenReq` [Ref 5, Ref 6, Ref 8, Ref 9]. This closes the LF relay and UWB distance-reduction ("ghost peak") attack paths identified in the D4 web evidence [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2, §4 G-06.
4. **Vehicle-state veto.** `SWC-BD-WAKE` vetoes kick triggers when vehicle speed is above 0 km/h *(illustrative)*, when the transmission is not PARK, when the tailgate is already moving, or during cold-crank load shed from `ECU-EN-PWR`.
5. **Command issuance with freshness.** A qualified request is sent over CAN FD to `ECU-BD-PTG` with AUTOSAR SecOC MAC + freshness counter and an independent E2E CRC/counter/Data-ID check; any reject holds `KickAuth = DENIED` and logs a security event to `ECU-SY-SEC` without exporting key material [Ref 8, Ref 9, Ref 10].
6. **Diagnostics and calibration.** `SWC-BD-DIAG` supports UDS `0x22`/`0x2E`/`0x31`/`0x19`/`0x14` and UDSonLIN `0x3C`/`0x3D` gatewaying through `ZCU-RR`, with `0x27` SecurityAccess or `0x29` Authentication gating electrode calibration and gesture thresholds [Ref 11, Ref 12].
7. **Fail-safe.** On electrode open/short, ADC saturation, UWB ranging inconsistency, SecOC replay or LIN timeout, the function fails **silent** (`KickGesture = INVALID`, no tailgate command) and never fails dangerous; the manual tailgate switch and mechanical key fallback remain available [Ref 6, Ref 7].

### 1.2 Placement gate G1–G5 decision

| Gate | Canonical decision rule | `ECU-BD-KICK` verdict and evidence |
|---|---|---|
| **G1** | ASIL-D / FTTI < 20 ms / direct safety actuator loop at edge | **Not primary.** The gesture path is QM and comfort-only; the anti-pinch reversal loop lives in `ECU-BD-PTG` inside the rear I/O island [D4 derivation](../domains/04-body-comfort-lighting.md) §5.8. |
| **G2** | Regional I/O, power distribution, local actuation | **Primary placement.** Bumper electrodes, local analogue front-end, `ZCU-RR` LIN commander channel and CAN FD zone access to `ECU-BD-PTG` [catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) §5. |
| **G3** | Fusion, optimisation, graphics, cloud/OTA orchestration | **Client only.** `HPC-CENTRAL` may supply convenience policy and diagnostics display; kick authorisation never depends on central compute availability. |
| **G4** | Redundancy, portability, failover across hardware | **Limited.** Logic can be mirrored in `ZCU-RR` / `ZCU-RL` peer state, but bumper electrode I/O cannot be host-swapped without duplicated harness; manual switch is the fallback (G-11 [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md)). |
| **G5** | Certified supplier black box, legacy validated binary | **Migration exception only.** Legacy capacitive kick modules may persist behind a `ZCU-RR` gateway during phased migration; no new gesture function is partitioned under G5 *(assumption)*. |

### 1.3 Host, SoC class, stack, power and thermal envelope

| Attribute | Derivation |
|---|---|
| **Host** | `ZCU-RR` primary host for gesture DSP, authorisation gate and wake arbitration; capacitive electrode front-end as LIN responder or hardwired analogue input *(assumption)* [catalogue baseline]. |
| **SoC class** | `S32K3` automotive MCU class *(catalogue baseline)* with HSM, ADC + comparator front-end and SBC wake logic; exact channel count and ADC resolution are pending the selected datasheet *(assumption)*. |
| **Software stack** | AUTOSAR CP R26-11 (published 2026-12-01 [Ref 1]), implemented with R24-11-compatible BSW contracts: Application SWCs → RTE → `Com`, `PduR`, `LinIf`/`LinTp`, `CanIf`/`CanTp`, `SecOC`, `E2EXf`, `Dcm`, `Dem`, `NvM`, `WdgM`, `FiM` → MCAL `Adc`, `Dio`, `Gpt`, `Lin`, `Can` [Ref 1, Ref 8, Ref 9, Ref 11]. No AP/DDS partition is required for the QM sensor node. |
| **Networks** | LIN 2.2A / ISO 17987 sub-bus at 1–20 kbit/s (19.2 kbit/s typical), 1–8 data bytes, PID parity, enhanced checksum on signal frames and classic checksum on diagnostic frames `0x3C` / `0x3D`; CAN FD zone/trunk 500 kbit/s arbitration / 2 Mbit/s data with SecOC + E2EXf; 1000BASE-T1 + SOME/IP diagnostics gateway to `HPC-CENTRAL` *(assumption)* [Ref 13, Ref 14, Ref 15]. |
| **Supply envelope (12 V)** | ISO 16750-2:2023 supply code A 6–16 V DC continuous, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle electrical architecture [Ref 16]. LV 124 E-01..E-23 OEM-derived electrical tests (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 17]. |
| **Quiescent current** | µA-class per-ECU sleep allocation (*sourced target* <100 µA at 12 V after 2 h soak [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3, G-01); low-IQ LDO <3 µA typical and nano-IQ wake circuitry <10 µA *(sourced silicon class)* [Ref 18]. The 01c mA-class ZCU allocation is an unresolved calibration conflict, not a reconciled target. |
| **Thermal / EMC** | ISO 16750-2 excludes EMC [Ref 16]; qualify emissions/immunity separately under CISPR 25, ISO 11452 and UN R10. Bumper electrode capacitance drift compensated over −30 °C to +80 °C *(illustrative ambient class, aligned to QC/T 1210-2024 operating envelope)* [Ref 19]. |
| **Safety / security** | QM for the gesture function *(catalogue allocation)*; security P1 *(assumption)* under ISO/SAE 21434 TARA and UN R155 CSMS because an unauthenticated kick command is an unauthorised-access vector; immobiliser type approval remains in `ECU-BD-PEPS` under UN R162 / UN R116 Part IV [Ref 6, Ref 7, Ref 20]. |

### 1.4 Variant applicability

| Variant | `ECU-BD-KICK` configuration delta *(assumption)* | Effect on SWCs |
|---|---|---|
| `VAR-CEV-001` (compact EV) | 2 capacitive electrodes, no radar companion, kick enable only with fob within rear bumper UWB zone | `SWC-BD-KICK-DSP` uses 2-channel differential filter; `SWC-BD-KICK-AUTH-GATE` requires rear anchor ranging |
| `VAR-PSUV-001` (premium SUV) | 3 electrodes + short-range radar confirmation, height-memory handshake with `ECU-BD-PTG`, welcome lighting trigger | Full gesture classifier, radar plausibility vote, SOME/IP convenience notification |
| `VAR-CVAN-001` (commercial van) | 24 V ISO 16750-2 code E supply, kick function disabled by coding; cargo-area switch only | Configuration gate disables all electrode channels at init; `SWC-BD-DIAG` reports `KICK_DISABLED_BY_CODING` |

### 1.5 Diagram — logical and physical kick-to-open topology

```mermaid
flowchart TD
  E1["Bumper capacitive electrodes and optional radar"] --> AFE["Low-IQ analogue front-end and wake comparator"]
  AFE -->|"LIN wake pulse or KL30 wake"| SBC["ZCU-RR SBC wake qualification"]
  SBC --> MCU["ZCU-RR S32K3 MCU"]
  MCU --> DSP["SWC-BD-KICK-DSP"]
  DSP -->|"KickGesture and quality metric"| AUTH["SWC-BD-KICK-AUTH-GATE"]
  PEPS["ECU-BD-PEPS UWB anchors and key auth"] -->|"CAN FD SecOC KeyAuthSta"| AUTH
  SEC["ECU-SY-SEC security events"] --> AUTH
  AUTH -->|"KickAuthSta and TailgateOpenReq"| WAKE["SWC-BD-WAKE"]
  PWR["ECU-EN-PWR and ECU-BD-BCM power mode"] -->|"VehicleState and ShedCommand"| WAKE
  PTG["ECU-BD-PTG power tailgate and anti-pinch"] -->|"TailgateStatus and latch state"| WAKE
  WAKE -->|"SecOC MAC and E2EXf over CAN FD"| PTG
  AUTH -->|"Dem event"| DIAG["SWC-BD-DIAG"]
  WAKE --> DIAG
  DIAG --> TST["Authorised tester via DoIP and UDSonLIN"]
```

Traces: `REQ-KICK-FN-001`..`003`, `REQ-BD-IF-003`, `REQ-BD-SE-001`, `UC-BD-08`.

### 1.6 Diagram — power, signal and redundancy path

```mermaid
flowchart LR
  BAT["KL30 battery and low-IQ always-on rail"] --> AFE["Electrode AFE and wake comparator"]
  BAT --> SBC["ZCU-RR SBC"]
  SBC --> MCU["S32K3 MCU and HSM"]
  AFE -->|"Wake qualifier"| SBC
  AFE -->|"ADC and comparator"| MCU
  MCU --> VETO["Wake and vehicle-state veto"]
  KEY["PEPS UWB range and SecOC freshness"] --> VETO
  VETO -->|"Qualified request"| BUS["CAN FD zone bus"]
  BUS --> PTG["ECU-BD-PTG motor and pinch loop"]
  VETO -->|"Reject or fail silent"| MAN["Manual tailgate switch and mechanical key fallback"]
  SBC -->|"Independent watchdog"| VETO
```

Traces: `REQ-KICK-SF-001`, `REQ-KICK-PT-003`, `REQ-KICK-EN-001`; the manual switch/mechanical path is the documented fallback for G-11 [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md).

### 1.7 Diagram — operating modes and power states

```mermaid
stateDiagram-v2
  state "SLEEP_ARMED" as SLEEP_ARMED
  state "WAKE_QUALIFY" as WAKE_QUALIFY
  state "SENSE_ACTIVE" as SENSE_ACTIVE
  state "AUTH_PENDING" as AUTH_PENDING
  state "GRANTED" as GRANTED
  state "DENIED" as DENIED
  state "SENSOR_FAULT" as SENSOR_FAULT
  state "CODING_OFF" as CODING_OFF
  [*] --> SLEEP_ARMED
  SLEEP_ARMED --> WAKE_QUALIFY: "Valid electrode differential or radar wake"
  WAKE_QUALIFY --> SENSE_ACTIVE: "SBC wake and KL15 or power-mode OK"
  WAKE_QUALIFY --> SLEEP_ARMED: "Noise or glitch rejected"
  SENSE_ACTIVE --> AUTH_PENDING: "Gesture signature classified"
  SENSE_ACTIVE --> SENSOR_FAULT: "Electrode open short or ADC saturation"
  AUTH_PENDING --> GRANTED: "UWB distance bound and SecOC freshness OK"
  AUTH_PENDING --> DENIED: "Ranging inconsistency or MAC replay"
  GRANTED --> SLEEP_ARMED: "Command sent and sleep delay elapsed"
  DENIED --> SLEEP_ARMED: "Security event logged and sleep delay elapsed"
  SENSOR_FAULT --> SLEEP_ARMED: "Ignition cycle or 0x14 clear and self-test"
  SLEEP_ARMED --> CODING_OFF: "Variant coding disables kick"
  CODING_OFF --> SLEEP_ARMED: "Authenticated recoding"
```

Traces: `REQ-KICK-FN-002`, `REQ-KICK-SE-001`, `REQ-KICK-PT-003`; sleep delay *(assumption 2–5 s)*.

---

## 2. Use-Case Catalogue (5 `UC-KICK-*`)

All ASIL tags, budgets, debounce values and electrode thresholds are *(illustrative)* unless a cited standard supplies a normative limit.

| ID | Use case | Trigger and preconditions | Lead SWC | Safety / priority *(illustrative)* | Observable outcome | Trace |
|---|---|---|---|---|---|---|
| `UC-KICK-01` | Authorised hands-free tailgate opening | Stationary vehicle, PARK, valid distance-bounded key behind rear bumper, horizontal foot sweep | `SWC-BD-KICK-DSP`, `SWC-BD-KICK-AUTH-GATE`, `SWC-BD-WAKE` | QM convenience, security P1 | `TailgateOpenReq` with SecOC MAC + E2E issued to `ECU-BD-PTG` within 2 s *(illustrative)*; `KickAuthSta = GRANTED` | `UC-BD-08`, `REQ-BD-FN-001` |
| `UC-KICK-02` | Relay and distance-reduction attack denial | LF/UWB relay or HRP ghost-peak attempt presents a valid rolling code while key is far | `SWC-BD-KICK-AUTH-GATE` | Security P1 *(assumption)* | UWB STS/CIR plausibility or freshness check fails; no `TailgateOpenReq`; DTC + `ECU-SY-SEC` event | `REQ-BD-SE-001`, `REQ-BD-SE-002` |
| `UC-KICK-03` | False-positive suppression in rain, wash and motion | Rain film, road grit, car wash or vehicle speed > 0 km/h | `SWC-BD-KICK-DSP`, `SWC-BD-WAKE` | QM / P2 | Signature/vehicle-state veto holds `KickGesture = INVALID`; no wake storm | `REQ-BD-PT-003`, `REQ-BD-CF-003` |
| `UC-KICK-04` | Low-power wake, sleep and cold-crank shed | KL30 present, Terminal 15 OFF, cold-crank dip | `SWC-BD-WAKE` | QM / P2 | Wake comparator qualifies before MCU run; comfort kick shed first; µA-class static sleep | `REQ-BD-EN-004`, `REQ-BD-PT-004`, `G-01` |
| `UC-KICK-05` | Electrode fault, calibration and UDSonLIN service | Open/short electrode, drift out of range or authorised tester session | `SWC-BD-DIAG` | QM / P1 | `Dem` event with voltage/temperature snapshot; `0x31` self-test; gated `0x2E` calibration write | `REQ-BD-DI-001`..`004`, `REQ-BD-CF-002` |

---

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and traces to canonical D4 IDs; `REQ-KICK-*` are dossier-local derivations that **trace to** (never replace) canonical `REQ-BD-*`, `REQ-BODY-*`, `UC-BD-*` identifiers. Status gates: **Status**: Approved.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-KICK-FN-001` | SYS.1 | On a qualified foot-sweep gesture with distance-bounded key behind the rear bumper, stationary vehicle and PARK, the kick function shall issue an authenticated `TailgateOpenReq` to `ECU-BD-PTG` and report `KickAuthSta = GRANTED` **Implements**: `DOM-BD-001`. | Hands-free access convenience bounded by anti-theft authorisation (`UC-BD-08`). | QM / P1 *(assumption)* | `UC-BD-08`, `REQ-BD-FN-001`, `REQ-BODY-DOOR-014` | HIL gesture matrix and vehicle track test | `UC-KICK-01` |
| `REQ-KICK-FN-002` | SWE.1 | The function shall deny kick authorisation when UWB range exceeds the rear proximity zone, when STS/CIR or freshness validation fails, or when vehicle speed is non-zero; denial shall not assert any tailgate command and shall log a security event **Implements**: `REQ-KICK-FN-001`. | Prevent relay-assisted theft and moving-vehicle false opens [Ref 6, Ref 7, Ref 9]. | Security P1 *(assumption)* | `REQ-BD-SE-001`, `REQ-BD-SE-002`, `REQ-BD-SF-001` | Relay/distance-reduction attack injection and HIL speed sweep | `UC-KICK-02`, `UC-KICK-03` |
| `REQ-KICK-FN-003` | SWE.1 | On electrode open/short, ADC saturation or LIN frame timeout, the function shall fail silent (`KickGesture = INVALID`), retain manual tailgate switch availability and report a `Dem` event without affecting `ECU-BD-PTG` anti-pinch. | Fail-safe isolation of a QM sensor fault from the safety-related tailgate loop. | QM / P1 | `REQ-BD-DI-003`, `REQ-BD-SF-004`, `REQ-BD-IF-003` | Bench fault injection and HIL manual-switch check | `UC-KICK-05` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-KICK-PT-001` | SYS.2 | Electrode qualification-to-`TailgateOpenReq` issuance shall complete within 2 s *(illustrative)* and the gesture classifier shall run in a 5 ms cyclic task with WCET <= 30 % of period *(illustrative)*; CAN FD zone cycle 20–100 ms and timeout 300 ms *(illustrative baseline)*. | Bound convenience latency without starving safety tasks [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3. | QM / P2 | `REQ-BD-PT-003`, `REQ-BD-PT-004` | HIL latency measurement and WCET trace | `UC-KICK-01` |
| `REQ-KICK-PT-002` | SWE.2 | LIN 2.2A commander schedule slots shall be 20–100 ms with 150 ms frame timeout and 20 ms switch/electrode debounce *(illustrative)*; LIN dominant wake pulse shall be 250 µs–5 ms per LIN 2.2A [Ref 13]. | Deterministic low-power wake and bus recovery. | QM / P2 | `REQ-BD-PT-003`, `REQ-BD-IF-003` | LIN schedule trace and wake-pulse scope capture | `UC-KICK-04` |
| `REQ-KICK-PT-003` | NFR | Kick-attributable parked current shall target <100 µA per 12 V ECU after 2 h soak (*sourced target* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3, G-01); LDO <3 µA typical and eFuse wake channel <10 µA *(sourced silicon class)* [Ref 18]; verify under LV 124 E-19 [Ref 17]. | Prevent battery discharge from an always-on rear sensor. | QM / P1 | `REQ-BD-PT-004`, `REQ-BD-EN-002` | E-19 closed-circuit measurement over 12 h after 2 h soak | `UC-KICK-04` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-KICK-SF-001` | SYS.1 | Safety Goal (allocated upstream): no unintended tailgate closing motion from a false gesture, and upstream anti-pinch force <=100 N in the 4–200 mm zone, is owned by `ECU-BD-PTG` with QM-to-ASIL freedom-from-interference from `ECU-BD-KICK`; ASIL pending OEM HARA (published window HARA yields ASIL A [Ref 21]). | Separate QM gesture sensor from the ASIL tailgate actuator loop per ISO 26262-9 [Ref 22]. | QM interface to ASIL-B *(illustrative)* | `REQ-BD-SF-001`, `HAZ-BD-001`, `REQ-BODY-WIN-002` | HARA/FFI review and HIL fault propagation test | `UC-KICK-01`, `UC-KICK-03` |
| `REQ-KICK-SF-002` | SYS.2 | TSR: `TailgateOpenReq` shall carry independent E2E CRC + counter + Data-ID and SecOC MAC + freshness; dual-inverted `KickAuth` storage shall be checked before assertion; safe state is `KickAuth = DENIED` with all electrode drives off **Status**: Approved. | Detect random and systematic corruption and prevent fail-dangerous output [Ref 9, Ref 10]. | QM / ASIL-B interface *(illustrative)* | `REQ-BD-SF-002`, `REQ-BD-IF-004` | Fault injection on CRC, counter, MAC and inverted word | `UC-KICK-01`, `UC-KICK-05` |
| `REQ-KICK-SF-003` | SWE.1 | SSR: an absent PEPS ranging frame or `ShedCommand` shall never be interpreted as proximity grant; SBC watchdog expiry shall force `DENIED` and report `Dem` immediately **Implements**: `REQ-KICK-SF-002`. | Absence of evidence is not authorisation [Ref 22]. | QM / security P1 | `REQ-BD-SF-003`, `REQ-BD-EN-004` | Unit fault injection and integration HIL | `UC-KICK-02`, `UC-KICK-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-KICK-SE-001` | SYS.2 | Kick-to-open authorisation shall be gated on UWB distance bounding (DS-TWR, IEEE 802.15.4z STS/CIR integrity and plausibility) with LF relay and HRP UWB distance-reduction ("ghost peak") resistance; a ranging inconsistency shall deny the request and log a security event to `ECU-SY-SEC` **Implements**: `REQ-BD-SE-001`. | Production answer to relay attack documented in D4 web-evidence §1.2 and §4 G-06 [Ref 5, Ref 6, Ref 7]. | Security P1 *(assumption)* | `REQ-BD-SE-001`, `REQ-BD-SE-002` | Relay rig + ghost-peak attack campaign and CIR plausibility test | `UC-KICK-02` |
| `REQ-KICK-SE-002` | SWE.1 | `KeyAuthSta` and `TailgateOpenReq` CAN FD I-PDUs shall be protected by SecOC MAC with monotonic freshness at PduR/CSM; replay or MAC mismatch shall be rejected and counted; keys reside in HSM storage with anti-rollback [Ref 8, Ref 9]. | Authenticity and freshness across the rear zone bus. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC negative test with replayed and truncated MAC | `UC-KICK-01`, `UC-KICK-02` |
| `REQ-KICK-SE-003` | SWE.2 | Protected diagnostic writes to gesture thresholds, electrode baseline and variant coding shall require `0x27` SecurityAccess or `0x29` Authentication first (ISO 14229-1:2026: `0x27` = SecurityAccess, `0x29` = Authentication); OTA/RXSWIN updates shall follow UN R156 01 series [Ref 11, Ref 23]. | Block calibration tampering and downgrade; preserve CSMS/SUMS evidence. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS auth bypass test and signed rollback test | `UC-KICK-05` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-KICK-DI-001` | SYS.2 | The function shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x31`, `0x19`, `0x14` via the `ZCU-RR` Dcm/DoIP gateway with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 11, Ref 12]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002` | UDS conformance suite and timing measurement | `UC-KICK-05` |
| `REQ-KICK-DI-002` | SWE.2 | LIN responder diagnostics shall use `0x3C` master request / `0x3D` slave response with NAD 0x00 reserved for go-to-sleep, 0x01–0x7D physical, 0x7E functional single-frame only and classic checksum; `ZCU-RR` shall handle schedule starvation [Ref 12, Ref 13, Ref 15]. | Reach the bumper sensor node through the LIN gateway. | QM / P1 | `REQ-BD-DI-002`, `REQ-BD-CF-002` | UDSonLIN segmentation and starvation fault test | `UC-KICK-05` |
| `REQ-KICK-DI-003` | SWE.3 | DTCs shall snapshot battery voltage, ambient/junction temperature, electrode capacitance delta, UWB range/status and SecOC/E2E failure counters; `0x31` RoutineControl shall cover electrode self-test and baseline learning with checksummed NVM result *(DTC hex codes illustrative)* [Ref 11, Ref 12]. | Traceable field diagnosis and EOL calibration. | QM / P2 | `REQ-BD-DI-003`, `REQ-BD-DI-004` | Fault injection plus `0x19` snapshot readback | `UC-KICK-03`, `UC-KICK-05` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-KICK-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` through a configuration gate that disables absent electrode/radar channels at init; invalid CRC defaults to `CODING_OFF` with no kick output. | One binary across variants and deterministic safe fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix and NVM CRC corruption test | `UC-KICK-04` |
| `REQ-KICK-CF-002` | SWE.2 | LDF, NAD tables, UWB rear-zone threshold, gesture dwell/sweep thresholds and market coding (UN R116/R162 vs FMVSS/QC/T tailgate policy) shall be generated from CRC-protected calibration sets without forking safety or security mechanism source [Ref 7, Ref 13]. | Regulatory and market compliance by data. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004` | LDF static audit and market-coding regression | `UC-KICK-01`, `UC-KICK-05` |
| `REQ-KICK-CF-003` | SWE.3 | 24 V `VAR-CVAN-001` shall select ISO 16750-2 code E limits (10–32 V, 36 V / 60 min) rather than 12 V code A limits [Ref 16]. | Prevent mis-qualified electrical stress limits. | QM / P2 | `REQ-BD-EN-001`, `REQ-BD-CF-003` | 24 V bench supply and coding check | `UC-KICK-04` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-KICK-IF-001` | SYS.2 | CAN FD `KickGesture`, `KickAuthSta`, `TailgateOpenReq` and `KeyAuthSta` I-PDUs shall use little-endian byte order unless a service contract states otherwise, RTE-invoked `E2EXf` CRC/counter/Data-ID and SecOC MAC + freshness on authorisation and command PDUs [Ref 9, Ref 10]. | Interoperable, tamper-evident rear-zone communication. | QM / ASIL-B interface *(illustrative)* | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-KICK-01`, `UC-KICK-02` |
| `REQ-KICK-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity, enhanced checksum for 2.x responders and classic checksum for `0x3C`/`0x3D`; safety-relevant status frames add a payload counter *(illustrative)* [Ref 13, Ref 14]. | Detect corrupted or stale electrode data. | QM / P2 | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum fault injection | `UC-KICK-05` |
| `REQ-KICK-IF-003` | SWE.1 | `VehicleState`, `ShedCommand` and `TailgateStatus` over SOME/IP + SD shall carry a sequence counter and MACsec on the backbone *(illustrative)*; 300 ms timeout *(illustrative)* shall hold `DENIED`; `KeyAuthSta` carries UWB range in centimetres and an STS/CIR status enum. | Preserve safe state on service loss. | QM / P1 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Network fault injection and status check | `UC-KICK-02`, `UC-KICK-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-KICK-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle architecture; 24 V variant uses code E 10–32 V [Ref 16]. | Electrical stress survival without unsafe output state. | QM / P1 | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification and functional status check | `UC-KICK-04` |
| `REQ-KICK-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 17]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 16]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC test reports | `UC-KICK-03`, `UC-KICK-04` |
| `REQ-KICK-EN-003` | HWE | Bumper electrodes and AFE shall tolerate water film, road salt, wash jets and −30 °C to +80 °C ambient *(illustrative class, aligned to QC/T 1210-2024 [Ref 19])* with baseline drift compensation; driver outputs shall survive LV 124 E-22 3× nominal for 30 min at `Tmax` [Ref 17]. | Prevent environmental false positives and hardware damage. | QM / P2 | `REQ-BD-EN-003`, `REQ-BD-EN-004` | Environmental chamber, salt/wash rig and E-22 bench | `UC-KICK-03` |

---

## 4. V-Model Level Chain and Paired Verification Artifacts

### 4.1 Level chain DOM → SWE.4 with paired ATP / STP / ITP / UTP

| Level | Development artifact / ID | Statement | Paired test artifact | Test objective | Trace | Status |
|---|---|---|---|---|---|---|
| `DOM` | `DOM-KICK-001` | D4 domain intent: hands-free rear access as QM convenience gated by distance-bounded key authorisation, with fail-silent sensor behaviour and µA-class parked current **Implements**: `DOM-BD-001` | `ATP-KICK-001` (Acceptance Test Plan) | Customer hands-free access acceptance and theft-resistance demonstration | `REQ-KICK-FN-001`..`003`, `UC-BD-08` | **Status**: Approved |
| `SYS.1` | `SYS1-KICK-001` | Vehicle functional and security goals: rear UWB zone authorisation, relay/distance-reduction denial, QM-to-ASIL FFI boundary toward `ECU-BD-PTG` anti-pinch (`<=100 N`, 4–200 mm upstream) [Ref 24, Ref 25] | `ATP-KICK-002` (Vehicle Acceptance) | Track gesture matrix, relay attack rig, UN R116/R162 context review and upstream anti-pinch witness | `REQ-KICK-FN-001`, `REQ-KICK-SF-001`, `REQ-KICK-SE-001` | **Status**: Approved |
| `SYS.2` | `SYS2-KICK-001` | Allocation to `ZCU-RR`, LIN 2.2A electrode front-end + CAN FD SecOC/E2EXf to `ECU-BD-PTG`, TSR/FSR, FFI and G2/G4 gates | `STP-KICK-001` (System Test Plan) | HIL network fault injection, UWB ranging inconsistency, LIN wake/sleep and cold-crank | `REQ-KICK-PT-001`, `REQ-KICK-SF-002`, `REQ-KICK-IF-001` | **Status**: Approved |
| `HAZ` | `HAZ-KICK-001` | HARA / TARA / FMEA for false-open theft, unintended tailgate motion, electrode fault and relay amplification; SEooC-FFI assumptions toward `ECU-BD-PTG` and `ECU-BD-PEPS` *(illustrative)* | ISO 26262 safety review + ISO/SAE 21434 TARA review | Confirm QM allocation vs ASIL A/B, attack feasibility rating and FFI criteria [Ref 20, Ref 22] | `REQ-KICK-SF-001`..`003`, `REQ-KICK-SE-001`..`003` | **Status**: Approved |
| `HWE` | `HWE-KICK-001` | Electrode AFE, nano-IQ LDO, ADC/comparator wake, LIN/CAN FD transceivers, SBC watchdog, ISO 16750-2 / LV 124 limits | `STP-KICK-002` (Hardware Integration Test) | Bench electrical stress, E-19/E-22, salt/wash environmental and wake-pulse qualification | `REQ-KICK-EN-001`..`003`, `REQ-KICK-PT-003` | **Status**: Approved |
| `SWE.1` | `SWE1-KICK-001` | Software safety and security requirements: dual-inverted `KickAuth`, SecOC/E2E rejection, UWB distance-bound gate, fail-silent on absence, Dem reporting | `ITP-KICK-001` (Software Integration Test Plan) | SiL/vECU SecOC, E2E, ranging fault and diagnostic verification | `REQ-KICK-SF-003`, `REQ-KICK-SE-001`..`003` | **Status**: Approved |
| `SWE.2` | `SWE2-KICK-001` | AUTOSAR CP R26-11 SWC partitioning, RTE/VFB ports, 5 ms DSP / 10 ms auth / 10 ms wake scheduling, BSW SecOC/E2EXf/Dcm/Dem/NvM/WdgM mapping [Ref 1, Ref 8, Ref 9, Ref 11] | `ITP-KICK-002` (Component Integration Test) | SWC-to-SWC and SWC-to-BSW integration on target/vECU | `REQ-KICK-PT-001`, `REQ-KICK-IF-002`, `REQ-KICK-DI-002` | **Status**: Approved |
| `SWE.3` | `SWE3-KICK-001` | Module/detailed design: per-SWC state machines, drift-compensated gesture classifier, authorisation arbiter, bounded loops and explicit error codes | `UTP-KICK-001` (Unit Test Plan) | Unit boundary, fault injection, state coverage, WCET | `REQ-KICK-FN-002`, `REQ-KICK-DI-003`, `REQ-KICK-CF-001` | **Status**: Approved |
| `SWE.4` | `SWE4-KICK-001` | Code-level constructs: static allocation, bounded loops, MISRA C:2025 / CERT C guards, dual-inverted authorisation word and explicit init | `UTP-KICK-002` (Unit Verification Report) | Static analysis, MC/DC where applicable, object-code and compiler check | `REQ-KICK-SF-002`, `REQ-KICK-SE-002` | **Status**: Approved |

### 4.2 Spec Kit + v-model artifact gate map

| Spec Kit + v-model ID | Artifact | Gate relation | Paired verification | Status |
|---|---|---|---|---|
| `REQ-KICK-001`..`024` | Requirement set (Section 3, 8 groups) | Drives `ATP-KICK-001`/`002`, `HAZ-KICK-001` | `ATP` acceptance | **Status**: Approved |
| `SYS-KICK-001`, `STP-KICK-001`/`002` | System architectural design + system/HW test specs | Realises `SYS.1`/`SYS.2`/`HWE` | `STP` system integration | **Status**: Approved |
| `HAZ-KICK-001` | HARA / TARA / FMEA with SEooC-FFI caveats | Feeds `SYS1-KICK-001` goals and `SYS2-KICK-001` TSR | ISO 26262 / 21434 review | **Status**: Approved |
| `ARCH-KICK-001`, `ITP-KICK-001`/`002` | Software architectural design + integration test specs | **Implements**: `SWE.1`/`SWE.2` | `ITP` integration | **Status**: Approved |
| `MOD-KICK-001`, `UTP-KICK-001`/`002` | Module design + unit test specs | **Implements**: `SWE.3`/`SWE.4` | `UTP` unit verification | **Status**: Approved |
| `TRACE-KICK-001` | Bidirectional traceability matrix | `DOM` <-> `SYS.1` <-> `SYS.2` <-> `HWE` <-> `SWE.1` <-> `SWE.2` <-> `SWE.3` <-> `SWE.4` | Coverage check at every gate | **Status**: Approved |

### 4.3 Diagram — relay-attack rejection and authorised kick sequence

```mermaid
sequenceDiagram
  participant "Key Fob and UWB Anchor" as KEY
  participant "ECU-BD-PEPS" as PEPS
  participant "Bumper Electrode AFE" as AFE
  participant "SWC-BD-KICK-DSP" as DSP
  participant "SWC-BD-KICK-AUTH-GATE" as AUTH
  participant "SWC-BD-WAKE" as WAKE
  participant "ECU-BD-PTG" as PTG
  participant "Dem and ECU-SY-SEC" as DEM
  AFE->>DSP: "Differential capacitance and wake qualifier"
  DSP->>AUTH: "KickGesture and quality metric"
  KEY->>PEPS: "UWB DS-TWR with STS and CIR"
  PEPS->>AUTH: "KeyAuthSta range and SecOC freshness"
  AUTH->>AUTH: "Range bound STS integrity and CIR plausibility"
  alt "Distance bound and freshness OK"
    AUTH->>WAKE: "KickAuth granted with dual-inverted word"
    WAKE->>PTG: "TailgateOpenReq with SecOC MAC and E2E"
    PTG-->>WAKE: "TailgateStatus opening"
  else "Relay or ghost-peak inconsistency detected"
    AUTH->>DEM: "Denied and security event with range snapshot"
    AUTH-->>WAKE: "KickAuth denied, no CAN FD command"
  end
```

Traces: `REQ-KICK-FN-001`, `REQ-KICK-FN-002`, `REQ-KICK-SE-001`, `REQ-KICK-SF-002`.

---

## 5. Per-SWC Design (4 SWCs)

### 5.0 SWC partition and canonical mapping

| Detailed SWC in this dossier | D4 domain SWC baseline | Primary ASIL / priority *(illustrative)* | AUTOSAR partition | Core responsibility |
|---|---|---|---|---|
| `SWC-BD-KICK-DSP` | `SWC-BD-KICK-DSP` | QM | CP Application SWC, 5 ms cyclic runnable | Electrode/radar acquisition, drift compensation, gesture classification |
| `SWC-BD-KICK-AUTH-GATE` | `SWC-BD-KICK-AUTH-GATE` | QM + security P1 | CP Application SWC, 10 ms cyclic runnable | UWB distance-bound gate, SecOC/E2E status evaluation, dual-inverted auth word |
| `SWC-BD-WAKE` | `SWC-BD-WAKE`, `SWC-BD-PWRMODE` client | QM | CP Application SWC, 10 ms cyclic + wake interrupt | Wake qualification, vehicle-state veto, command issuance and sleep |
| `SWC-BD-DIAG` | `SWC-BD-DIAG` | QM | CP Application SWC + Dcm/Dem client | UDS/UDSonLIN, DTC snapshots, calibration and variant coding |

---

### 5.1 `SWC-BD-KICK-DSP` — Electrode Signal Conditioning and Gesture Classification

**Responsibility.** Convert raw differential capacitance (and optional radar micro-Doppler) into a bounded `KickGesture` quality estimate with temperature/drift compensation and false-positive rejection [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2. Interface: `Adc_RawElectrode[3]`, `Radar_Track` → `KickGesture`, `GestureQuality`, `ElectrodeFaultBitmap` via RTE sender-receiver ports.

#### 5.1.1 Block architecture

```mermaid
flowchart LR
  ADC["MCAL Adc differential electrodes and radar"] --> FILT["Baseline drift and low-pass filter"]
  TEMP["Ambient and die temperature"] --> FILT
  CFG["NVM gesture calibration and variant gate"] --> FILT
  FILT --> FEAT["Feature extraction sweep arc dwell and height"]
  FEAT --> CLS["Two-stage gesture classifier"]
  CLS --> QUAL["Quality and plausibility monitor"]
  QUAL -->|"KickGesture and GestureQuality"| AUTH["SWC-BD-KICK-AUTH-GATE"]
  QUAL -->|"ElectrodeFaultBitmap"| DIAG["SWC-BD-DIAG"]
  WDG["WdgM alive supervision"] --> CLS
```

Traces: `REQ-KICK-FN-001`, `REQ-KICK-PT-001`, `REQ-KICK-EN-003`.

#### 5.1.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["5 ms DSP runnable"] --> CFGOK["Variant and calibration CRC valid"]
  CFGOK -->|"No"| SAFE["Gesture INVALID, electrodes off, Dem coding fault"]
  CFGOK -->|"Yes"| HWOK["ADC range and electrode plausibility OK"]
  HWOK -->|"No"| FAULT["Gesture INVALID, latch electrode DTC"]
  HWOK -->|"Yes"| DRIFT["Update slow baseline drift estimate"]
  DRIFT --> FEAT["Compute sweep arc dwell and approach arc"]
  FEAT --> MATCH["Signature inside calibrated envelope"]
  MATCH -->|"No"| REJECT["Gesture INVALID, no wake escalation"]
  MATCH -->|"Yes"| WET["Wet and wash plausibility veto clear"]
  WET -->|"No"| REJECT
  WET -->|"Yes"| EMIT["Emit KickGesture with GestureQuality"]
```

Traces: `REQ-KICK-FN-003`, `REQ-KICK-EN-003`; thresholds *(illustrative)*.

#### 5.1.3 Interaction sequence (gesture and electrode fault)

```mermaid
sequenceDiagram
  participant "AFE and ADC" as HW
  participant "SWC-BD-KICK-DSP" as DSP
  participant "SWC-BD-KICK-AUTH-GATE" as AUTH
  participant "Dem and Dcm" as DEM
  HW-->>DSP: "Differential capacitance samples and temperature"
  DSP->>DSP: "Baseline update and feature extraction"
  DSP->>AUTH: "KickGesture valid and quality score"
  HW-->>DSP: "Open electrode signature on channel 2"
  DSP->>DEM: "Dem_SetEventStatus electrode open with voltage temperature snapshot"
  DSP->>AUTH: "KickGesture INVALID and ElectrodeFaultBitmap"
  AUTH-->>DSP: "Auth hold denied"
```

Traces: `REQ-KICK-DI-003`, `REQ-KICK-FN-003`.

#### 5.1.4 State machine

```mermaid
stateDiagram-v2
  state "BASELINE_LEARN" as BASELINE_LEARN
  state "IDLE_MONITOR" as IDLE_MONITOR
  state "CANDIDATE" as CANDIDATE
  state "CLASSIFIED" as CLASSIFIED
  state "REJECTED" as REJECTED
  state "ELECTRODE_FAULT" as ELECTRODE_FAULT
  [*] --> BASELINE_LEARN
  BASELINE_LEARN --> IDLE_MONITOR: "Stable baseline for calibrated settle time"
  IDLE_MONITOR --> CANDIDATE: "Differential above noise floor"
  CANDIDATE --> CLASSIFIED: "Signature envelope matched"
  CANDIDATE --> REJECTED: "Signature outside envelope"
  CLASSIFIED --> IDLE_MONITOR: "Gesture emitted"
  REJECTED --> IDLE_MONITOR: "Debounce elapsed"
  IDLE_MONITOR --> ELECTRODE_FAULT: "Open short or ADC saturation"
  ELECTRODE_FAULT --> BASELINE_LEARN: "Root cause cleared and 0x31 self-test"
```

Traces: `REQ-KICK-FN-001`, `REQ-KICK-FN-003`; settle time *(illustrative)*.

#### 5.1.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `Adc_RawElectrode[3]`, optional `Radar_Track`, ambient/die temperature, NVM calibration, WdgM alive. |
| **Outputs** | `KickGesture`, `GestureQuality`, `ElectrodeFaultBitmap`, `Dem` events. |
| **Scheduling** | 5 ms cyclic runnable in QM partition; WCET <= 30 % of period *(illustrative)*; independent of ASIL tailgate task scheduling [Ref 22]. |
| **Calibration** | Electrode noise floor, low-pass cutoff, drift time constant, sweep arc/dwell/height envelope, wet-film veto thresholds *(illustrative)*; CRC-protected NVM dataset selected by `VAR-*` [Ref 13]. |
| **Failure modes / DTC / UDS** | Electrode open `B2224-01` *(illustrative)*; short to ground `B2224-02` *(illustrative)*; short to battery / ADC saturation `B2224-03` *(illustrative)*; drift out of range `B2224-04` *(illustrative)*; calibration CRC `B2224-05` *(illustrative)*; read via `0x19`, clear via `0x14`, self-test/baseline learn via `0x31` [Ref 11]. |

---

### 5.2 `SWC-BD-KICK-AUTH-GATE` — Proximity, Relay Resistance and Authorisation Gate

**Responsibility.** Decide whether a classified gesture may become a `TailgateOpenReq`, enforcing UWB distance bounding, STS/CIR plausibility, SecOC freshness and dual-inverted `KickAuth` storage. Interface: `KickGesture`, `KeyAuthSta`, `SecOC_RxStatus`, `E2E_RxStatus` → `KickAuthSta`, `AuthDenialReason`, `SecurityEvent` [Ref 6, Ref 8, Ref 9].

#### 5.2.1 Block architecture

```mermaid
flowchart LR
  GEST["KickGesture and GestureQuality"] --> ARB["Authorisation arbiter"]
  RNG["KeyAuthSta UWB range STS and CIR status"] --> BOUND["Distance-bound and attack detector"]
  SEC["SecOC MAC and freshness status"] --> BOUND
  E2E["RTE E2EXf status"] --> BOUND
  MCODE["Market and variant coding"] --> ARB
  BOUND -->|"Range OK and no attack"| ARB
  BOUND -->|"Relay or ghost peak suspected"| DENY["Dual-inverted KickAuth denied"]
  ARB -->|"All gates OK"| GRANT["Dual-inverted KickAuth granted"]
  GRANT --> WAKE["SWC-BD-WAKE"]
  DENY --> WAKE
  DENY --> LOG["Dem and ECU-SY-SEC event"]
```

Traces: `REQ-KICK-SE-001`, `REQ-KICK-SE-002`, `REQ-KICK-SF-002`.

#### 5.2.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["10 ms auth runnable"] --> GEST["KickGesture valid and quality above floor"]
  GEST -->|"No"| DENY["KickAuth denied, no command"]
  GEST -->|"Yes"| RANGE["UWB range inside rear zone and fresh"]
  RANGE -->|"No or timeout"| DENY
  RANGE -->|"Yes"| STS["STS integrity and CIR plausibility OK"]
  STS -->|"No, relay or ghost peak"| SECLOG["Deny, latch security DTC, report ECU-SY-SEC"]
  STS -->|"Yes"| MAC["SecOC MAC freshness and E2E CRC OK"]
  MAC -->|"No"| SECLOG
  MAC -->|"Yes"| VETO["Vehicle stationary and not already opening"]
  VETO -->|"No"| DENY
  VETO -->|"Yes"| GRANT["Set dual-inverted KickAuth granted and emit KickAuthSta"]
```

Traces: `REQ-KICK-FN-002`, `REQ-KICK-SE-001`, `REQ-KICK-SF-003`; rear zone threshold *(illustrative)*, normative status is distance bounding regardless of threshold value [Ref 6, Ref 7].

#### 5.2.3 Interaction sequence (UWB attack rejection)

```mermaid
sequenceDiagram
  participant "Relay Attacker and Far Key" as ATK
  participant "ECU-BD-PEPS" as PEPS
  participant "SWC-BD-KICK-AUTH-GATE" as AUTH
  participant "SWC-BD-WAKE" as WAKE
  participant "Dem and ECU-SY-SEC" as DEM
  ATK->>PEPS: "Relayed LF and UWB frames with valid rolling code"
  PEPS->>AUTH: "KeyAuthSta range outside rear zone, STS or CIR anomaly"
  AUTH->>AUTH: "Compare CIR peak shape and freshness counter"
  AUTH->>WAKE: "KickAuth denied, dual-inverted word not asserted"
  AUTH->>DEM: "Security event with range and anomaly flags"
  WAKE-->>AUTH: "No TailgateOpenReq issued"
```

Traces: `REQ-KICK-SE-001`, `REQ-KICK-FN-002`; attack model from [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2 and G-06.

#### 5.2.4 State machine

```mermaid
stateDiagram-v2
  state "AUTH_IDLE" as AUTH_IDLE
  state "EVALUATING" as EVALUATING
  state "GRANT_WINDOW" as GRANT_WINDOW
  state "DENIED_COOLDOWN" as DENIED_COOLDOWN
  state "SECURITY_LATCH" as SECURITY_LATCH
  [*] --> AUTH_IDLE
  AUTH_IDLE --> EVALUATING: "KickGesture valid"
  EVALUATING --> GRANT_WINDOW: "UWB bound STS CIR MAC E2E and state OK"
  EVALUATING --> DENIED_COOLDOWN: "Range or state veto"
  EVALUATING --> SECURITY_LATCH: "Relay ghost peak or SecOC replay"
  GRANT_WINDOW --> AUTH_IDLE: "Grant window elapsed or command acknowledged"
  DENIED_COOLDOWN --> AUTH_IDLE: "Cooldown elapsed"
  SECURITY_LATCH --> AUTH_IDLE: "Diagnostic clear and key re-provisioning"
```

Traces: `REQ-KICK-SE-001`, `REQ-KICK-SE-002`; cooldown *(illustrative)*.

#### 5.2.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `KickGesture`, `GestureQuality`, `KeyAuthSta` (range cm, STS/CIR status, rolling counter), `SecOC_RxStatus`, `E2E_RxStatus`, `VehicleState`. |
| **Outputs** | `KickAuthSta`, `AuthDenialReason`, dual-inverted `KickAuth` word, `SecurityEvent`, `Dem` events. |
| **Scheduling** | 10 ms cyclic runnable in QM partition with security P1 mechanisms; HSM-backed MAC verification at PduR/CSM [Ref 8, Ref 9]. |
| **Calibration** | Rear UWB proximity zone, grant window, denial cooldown and CIR plausibility margins *(illustrative)*; market coding per UN R116 context / OEM TARA *(assumption)* [Ref 6, Ref 7, Ref 20]. |
| **Failure modes / DTC / UDS** | Relay or distance-reduction attempt `B2224-41` *(illustrative)*; SecOC replay/MAC mismatch `U0100` or `B2224-42` *(illustrative)*; UWB range timeout `U0140` *(illustrative)*; read via `0x19`, clear via `0x14`, `0x27`/`0x29` gate for key/counter provisioning [Ref 11, Ref 23]. |

---

### 5.3 `SWC-BD-WAKE` — Wake Qualification, Vehicle-State Veto and Command Issuance

**Responsibility.** Qualify wake events before releasing the MCU, arbitrate vehicle-state vetoes and load shedding, and issue `TailgateOpenReq` only on a dual-inverted granted authorisation word. Interface: `WakeSource`, `VehicleState`, `ShedCommand`, `KickAuth` → `TailgateOpenReq`, `WakeAck`, `SleepRequest` [D4 derivation](../domains/04-body-comfort-lighting.md) §5.8.

#### 5.3.1 Block architecture

```mermaid
flowchart LR
  AFE["Analogue wake comparator"] --> SBC["SBC wake qualification"]
  SBC --> ARB["Wake source arbiter"]
  LIN["LIN dominant wake 250 us to 5 ms"] --> ARB
  PWR["ECU-EN-PWR and ShedCommand"] --> ARB
  ARB --> VETO["Vehicle-state veto speed PARK tailgate moving"]
  AUTH["Dual-inverted KickAuth from AUTH-GATE"] --> ISSUE["Command issuance and freshness counter"]
  VETO --> ISSUE
  ISSUE --> SEC["SecOC MAC and E2EXf at PduR and RTE"]
  SEC --> PTG["ECU-BD-PTG over CAN FD"]
  ISSUE --> SLEEP["Sleep delay and uA sleep controller"]
  SLEEP --> SBC
  WDG["SBC independent watchdog"] --> SLEEP
```

Traces: `REQ-KICK-PT-002`, `REQ-KICK-PT-003`, `REQ-KICK-SF-003`.

#### 5.3.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["Wake or 10 ms runnable"] --> VALID["Wake source qualified by SBC"]
  VALID -->|"No"| SLEEP["Return to SLEEP_ARMED, no CAN FD traffic"]
  VALID -->|"Yes"| MOV["Vehicle speed zero, PARK and tailgate idle"]
  MOV -->|"No"| SLEEP
  MOV -->|"Yes"| SHED["Cold-crank shed active"]
  SHED -->|"Yes"| SLEEP
  SHED -->|"No"| WORD["Dual-inverted KickAuth valid"]
  WORD -->|"No"| DENY["Deny, Dem auth fault, no command"]
  WORD -->|"Yes"| FRESH["Freshness and MAC assembled"]
  FRESH --> SEND["Emit TailgateOpenReq over CAN FD"]
  SEND --> DONE["Start calibrated sleep delay after ack or timeout"]
```

Traces: `REQ-KICK-FN-001`, `REQ-KICK-SF-003`, `REQ-KICK-PT-003`; sleep delay *(assumption 2–5 s)*.

#### 5.3.3 Interaction sequence (wake, shed and sleep)

```mermaid
sequenceDiagram
  participant "AFE and SBC" as HW
  participant "SWC-BD-WAKE" as WAKE
  participant "ECU-EN-PWR" as PWR
  participant "SWC-BD-KICK-AUTH-GATE" as AUTH
  participant "ECU-BD-PTG" as PTG
  participant "SWC-BD-DIAG" as DIAG
  HW->>WAKE: "Qualified wake qualifier and LIN wake pulse"
  PWR->>WAKE: "VehicleState RUN and ShedCommand none"
  AUTH->>WAKE: "Dual-inverted KickAuth granted"
  WAKE->>PTG: "TailgateOpenReq with SecOC MAC and E2E"
  PTG-->>WAKE: "TailgateStatus opening"
  WAKE->>DIAG: "Wake source and sleep reason counters"
  PWR->>WAKE: "ShedCommand cold crank"
  WAKE->>HW: "Sleep request and electrode AFE armed"
```

Traces: `REQ-KICK-PT-002`, `REQ-KICK-PT-003`, `REQ-KICK-IF-003`.

#### 5.3.4 State machine

```mermaid
stateDiagram-v2
  state "SLEEP_ARMED" as SLEEP_ARMED
  state "WAKE_QUALIFY" as WAKE_QUALIFY
  state "VETO_CHECK" as VETO_CHECK
  state "COMMAND_ISSUE" as COMMAND_ISSUE
  state "HOLD_DENIED" as HOLD_DENIED
  state "SLEEP_DELAY" as SLEEP_DELAY
  [*] --> SLEEP_ARMED
  SLEEP_ARMED --> WAKE_QUALIFY: "Valid wake qualifier"
  WAKE_QUALIFY --> VETO_CHECK: "SBC and MCU awake"
  WAKE_QUALIFY --> SLEEP_ARMED: "Glitch rejected"
  VETO_CHECK --> COMMAND_ISSUE: "Vetoes clear and KickAuth granted"
  VETO_CHECK --> HOLD_DENIED: "Veto active or auth invalid"
  COMMAND_ISSUE --> SLEEP_DELAY: "Command ack or timeout"
  HOLD_DENIED --> SLEEP_DELAY: "Denial logged"
  SLEEP_DELAY --> SLEEP_ARMED: "Sleep delay elapsed and no new wake"
```

Traces: `REQ-KICK-PT-002`, `REQ-KICK-SF-003`.

#### 5.3.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | `WakeQualifier`, `WakeSource`, `VehicleState`, `ShedCommand`, `TailgateStatus`, dual-inverted `KickAuth`, WdgM trigger. |
| **Outputs** | `TailgateOpenReq` (SecOC + E2EXf), `WakeAck`, `SleepRequest`, wake/sleep reason counters. |
| **Scheduling** | 10 ms cyclic runnable plus wake interrupt path in `ZCU-RR`; LIN wake pulse 250 µs–5 ms [Ref 13]; SBC independent watchdog *(assumption)*. |
| **Calibration** | Sleep delay 2–5 s *(assumption)*, wake debounce 20 ms *(illustrative)*, LIN frame timeout 150 ms *(illustrative)*, cold-crank shed order [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3. |
| **Failure modes / DTC / UDS** | Spurious wake storm `B2224-11` *(illustrative)*; watchdog reset `B2224-12` *(illustrative)*; CAN FD timeout to `ECU-BD-PTG` `U0100` *(illustrative)*; read via `0x19`, clear via `0x14`, wake history via `0x22` DID [Ref 11]. |

---

### 5.4 `SWC-BD-DIAG` — Diagnostics, Calibration and Variant Gateway

**Responsibility.** Expose UDS services on the `ZCU-RR` diagnostic path, gateway UDSonLIN to the electrode sensor node, manage DTC snapshots and authenticated calibration/variant coding. Interface: `Dcm`/`Dem`/`NvM`/`FiM` BSW services and `E2EXf`/`SecOC` status aggregation [Ref 11, Ref 12].

#### 5.4.1 Block architecture

```mermaid
flowchart LR
  TST["Authorised tester DoIP and CAN FD"] --> DCM["Dcm UDS L5 to L7"]
  DCM --> AUTH["0x27 SecurityAccess or 0x29 Authentication"]
  AUTH --> GW["LIN UDSonLIN gateway 0x3C and 0x3D"]
  GW --> SLV["Bumper electrode LIN responder"]
  DCM --> CAL["Calibration and variant manager"]
  NVM["NvM CRC double buffer"] --> CAL
  CAL --> DSP["Gesture calibration to SWC-BD-KICK-DSP"]
  CAL --> AUTHG["Coding to SWC-BD-KICK-AUTH-GATE"]
  DEM["Dem events and snapshots"] --> DCM
  DSP --> DEM
  AUTHG --> DEM
  WAKE["SWC-BD-WAKE"] --> DEM
```

Traces: `REQ-KICK-DI-001`, `REQ-KICK-DI-002`, `REQ-KICK-CF-001`, `REQ-KICK-SE-003`.

#### 5.4.2 Decision flowchart (explicit fail-safe branch)

```mermaid
flowchart TD
  START["Diagnostic request received"] --> SESS["Diagnostic session active and S3Server OK"]
  SESS -->|"No"| IGNORE["Ignore and hold safe coding, no output"]
  SESS -->|"Yes"| PROT["Protected service 0x2E or 0x31 or 0x10 extended"]
  PROT -->|"No"| READ["Serve 0x22 0x19 0x14 within configured gates"]
  PROT -->|"Yes"| GATE["0x27 SecurityAccess or 0x29 Authentication passed"]
  GATE -->|"No"| NRC["NRC 0x33 or 0x34 and security event"]
  GATE -->|"Yes"| CRC["Candidate calibration CRC and range check"]
  CRC -->|"No"| REJECT["Reject write, keep last valid NVM dataset"]
  CRC -->|"Yes"| COMMIT["Double-buffer commit, Dem clear if requested"]
  READ --> END["Response to tester"]
  REJECT --> END
  NRC --> END
  COMMIT --> END
```

Traces: `REQ-KICK-SE-003`, `REQ-KICK-DI-001`, `REQ-KICK-CF-001`; NRC codes *(illustrative)* [Ref 11].

#### 5.4.3 Interaction sequence (gated calibration write and snapshot read)

```mermaid
sequenceDiagram
  participant "Authorised Tester" as TST
  participant "SWC-BD-DIAG" as DIAG
  participant "Dcm and Dem" as DCM
  participant "NvM" as NVM
  participant "SWC-BD-KICK-DSP" as DSP
  TST->>DCM: "UDS 0x29 Authentication or 0x27 SecurityAccess"
  DCM-->>TST: "Authentication granted"
  TST->>DIAG: "0x2E write gesture threshold dataset"
  DIAG->>DIAG: "CRC range and variant check"
  DIAG->>NVM: "Double-buffer write with CRC"
  DIAG->>DSP: "Activate validated calibration"
  TST->>DCM: "0x19 ReadDTCInformation"
  DCM-->>TST: "DTC and snapshot voltage temperature range"
```

Traces: `REQ-KICK-DI-001`, `REQ-KICK-DI-003`, `REQ-KICK-SE-003`.

#### 5.4.4 State machine

```mermaid
stateDiagram-v2
  state "DIAG_DEFAULT" as DIAG_DEFAULT
  state "EXTENDED_SESSION" as EXTENDED_SESSION
  state "AUTH_PENDING" as AUTH_PENDING
  state "CAL_WRITE" as CAL_WRITE
  state "LIN_GATEWAY" as LIN_GATEWAY
  state "SAFE_CODING" as SAFE_CODING
  [*] --> DIAG_DEFAULT
  DIAG_DEFAULT --> EXTENDED_SESSION: "0x10 extendedDiagnosticSession"
  EXTENDED_SESSION --> AUTH_PENDING: "Protected service requested"
  AUTH_PENDING --> CAL_WRITE: "0x27 or 0x29 passed"
  AUTH_PENDING --> DIAG_DEFAULT: "Auth failed and NRC sent"
  CAL_WRITE --> DIAG_DEFAULT: "CRC OK and double-buffer committed"
  CAL_WRITE --> SAFE_CODING: "CRC invalid, keep last valid dataset"
  SAFE_CODING --> DIAG_DEFAULT: "0x14 clear or 0x31 restore calibration"
  EXTENDED_SESSION --> LIN_GATEWAY: "UDSonLIN target NAD"
  LIN_GATEWAY --> DIAG_DEFAULT: "0x3C and 0x3D exchange complete"
```

Traces: `REQ-KICK-DI-002`, `REQ-KICK-CF-001`, `REQ-KICK-SE-003`.

#### 5.4.5 Inputs, outputs, scheduling, calibration and failure modes

| Contract | Detail |
|---|---|
| **Inputs** | Dcm indications, `Dem` event status, `NvM` read/write results, `FiM` inhibition state, `SecOC`/`E2EXf` counters. |
| **Outputs** | UDS responses, UDSonLIN `0x3C`/`0x3D` frames, calibration datasets, variant coding, `Dem` snapshots. |
| **Scheduling** | Event-triggered on diagnostic receive + 10 ms gateway poll; Dcm handles OSI layers 5–7 with PduR transport [Ref 11, Ref 12]. |
| **Calibration** | P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative)*, NAD table and LDF from D4 topology, CRC-protected calibration sets *(assumption)* [Ref 13, Ref 15]. |
| **Failure modes / DTC / UDS** | NVM CRC invalid `B2224-05` *(illustrative)*; LIN schedule starvation `B2224-07` *(illustrative)*; unauthorised write attempt `B2224-43` *(illustrative)*; services `0x22`, `0x2E`, `0x31`, `0x19`, `0x14`, `0x27`, `0x29` [Ref 11, Ref 12, Ref 23]. |

---

### 5.5 SWE.4 code-level design guard (illustrative C pattern)

```c
#include <stdint.h>
/* MISRA C:2025 / CERT C: static storage, bounded loops, explicit init, no dynamic allocation */
#define KICK_AUTH_OK        UINT16_C(0xA55Cu)
#define KICK_AUTH_INVERSE   UINT16_C(0x5AA3u)
#define KICK_MAX_RANGE_CM   UINT16_C(120u) /* (illustrative) rear proximity zone */

typedef struct {
    uint16_t ok;
    uint16_t inverse;
    uint16_t range_cm;
    uint8_t  sts_ok;
    uint8_t  cir_ok;
    uint8_t  secoc_ok;
    uint8_t  e2e_ok;
    uint8_t  vehicle_idle;
    uint32_t freshness;
} Kick_AuthWordType;

static Kick_AuthWordType g_kick_auth = {
    KICK_AUTH_OK, KICK_AUTH_INVERSE, KICK_MAX_RANGE_CM,
    0u, 0u, 0u, 0u, 0u, 0u
};

uint8_t Kick_IsGrantValid(const Kick_AuthWordType *p, uint32_t rx_freshness)
{
    uint8_t ret = 0u;
    if ((p != NULL) && (p->ok == KICK_AUTH_OK) &&
        (p->inverse == KICK_AUTH_INVERSE) &&
        (p->range_cm <= KICK_MAX_RANGE_CM) &&
        (p->sts_ok == 1u) && (p->cir_ok == 1u) &&
        (p->secoc_ok == 1u) && (p->e2e_ok == 1u) &&
        (p->vehicle_idle == 1u) &&
        (rx_freshness > p->freshness)) {
        ret = 1u;
    }
    /* On any failed range, STS/CIR, SecOC or E2E check: hold DENIED,
       call Dem_SetEventStatus and never assert TailgateOpenReq. */
    return ret;
}
```

Traces: `REQ-KICK-SF-002`, `REQ-KICK-SE-001`, `REQ-KICK-SE-002`; pattern aligned with [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) §7.

---

## 6. Failure Mode, DTC/UDS and Diagnostics Summary

| Failure mode | Detection mechanism | Safe state | DTC *(illustrative)* | UDS service | Trace |
|---|---|---|---|---|---|
| Electrode open / short to ground or battery | Off-state capacitance and ADC range comparator | `KickGesture = INVALID`, manual switch retained | `B2224-01`, `B2224-02`, `B2224-03` | `0x19`, `0x14`, `0x31` self-test | `REQ-KICK-FN-003` |
| Calibration or variant CRC invalid | Double-buffered NVM CRC at init and on write | `CODING_OFF`, no kick output | `B2224-05` | `0x31` restore, `0x2E` gated write | `REQ-KICK-CF-001` |
| LF/UWB relay or HRP distance-reduction attempt | UWB range bound, STS integrity, CIR plausibility | `DENIED`, security event to `ECU-SY-SEC` | `B2224-41` | `0x19`, `0x27`/`0x29` gate | `REQ-KICK-SE-001` |
| SecOC replay / MAC mismatch / E2E failure | Freshness counter + MAC at PduR, E2EXf status at RTE | Reject PDU, `DENIED` | `B2224-42`, `U0100` | `0x19` snapshot | `REQ-KICK-SE-002` |
| PEPS `KeyAuthSta` timeout or SBC watchdog expiry | Sequence counter, SD TTL, independent watchdog | `DENIED`, no spurious command | `U0140`, `B2224-12` | `0x19`, `0x22` | `REQ-KICK-SF-003` |
| LIN schedule starvation / NAD collision | Commander schedule watchdog | `SLEEP_ARMED`, hold last confirmed state | `B2224-07` | UDSonLIN `0x3C`/`0x3D` | `REQ-KICK-DI-002` |
| Wet-film / wash / motion false trigger | Signature envelope + speed/PARK veto | `Gesture INVALID`, no wake storm | `B2224-11` | `0x19`, `0x22` wake counters | `REQ-KICK-PT-002` |

---

## Reality Cross-Check

- **Logical function vs metal box.** The 153-ID catalogue lists `ECU-BD-KICK` as one canonical entry with `LIN`, `QM`, `ZCU-RR`, but production power liftgate modules commonly integrate the kick/radar sensor interface into the rear module or a dedicated LIN sensor slave; `ZCU-RR` owns LIN master, wake coordination and authorisation gate, while `ECU-BD-PTG` owns the spindle drive and pinch strips [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §1.2 and G-02, G-10.
- **UN R116 UWB relay attack resistance — scope precision.** UN R116 Part IV / UN R162 govern immobiliser type approval, while UN R116 paragraph 1.9 explicitly excludes radio transmission frequencies [Ref 6, Ref 7]. Amendment 10 adds close-proximity / digital-key provisions, but UWB distance bounding (IEEE 802.15.4z STS + DS-TWR, CIR plausibility) is fundamentally an ISO/SAE 21434 TARA countermeasure against LF relay and HRP UWB distance-reduction ("ghost peak") attacks [Ref 5, Ref 6, Ref 20]. This dossier therefore applies UWB relay resistance to kick-to-open without claiming UN R116 radio approval for the kick sensor itself.
- **Normative vs illustrative limits.** Rear UWB zone 120 cm, 5 ms/10 ms task periods, 2 s gesture-to-command, 20–100 ms LIN slots, 150 ms LIN timeout, 2–5 s sleep delay and all `B2224-*` DTC hex codes are *(illustrative)* / *(assumption)*; the LIN 250 µs–5 ms wake pulse and 1–20 kbit/s / 8-byte frame limits are normative [Ref 13]. Parked-current <100 µA per 12 V ECU is a *sourced OEM target* from [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3, not a regulation.
- **FMVSS 118 scope for the downstream actuator.** NHTSA explicitly interprets that FMVSS No. 118 does **not** apply to power-operated liftgates [Ref 25]; tailgate anti-pinch limits (≤50 N pinch-strip zone, ≤150 N bottom zone) instead come from QC/T 1210-2024 para 4.2.4 [Ref 19]. `ECU-BD-KICK` must never relax the upstream `ECU-BD-PTG` pinch loop, and this dossier does **not** claim FMVSS 118 conformance for kick-to-open.
- **FFI and QM-to-ASIL boundary.** `ECU-BD-KICK` is QM while `ECU-BD-PTG` carries ASIL-B *(illustrative)* anti-pinch. ISO 26262-9:2018 Clause 5.4.9 / Table 1 coexistence criteria must be shown between the QM gesture runnables and the ASIL motor/pinch task; E2E + SecOC + dual-inverted `KickAuth` are the specified mechanisms, not a substitute for an OEM HARA/FFI sign-off [Ref 22].
- **UDS service-number correction and AUTOSAR mechanism precision.** `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 11]; `0x3C`/`0x3D` diagnostic LIN frames always use classic checksum while LIN 2.x signal frames use enhanced checksum [Ref 13, Ref 15]; RTE-invoked E2EXf requires the receiving SWC to evaluate the check return code, and SecOC integrates at PduR with CSM and a Freshness Manager [Ref 9, Ref 10].
- **Open calibration ledger.** Complete OEM TARA for UWB relay/ghost-peak attack feasibility and anchor count; set rear proximity zone and CIR plausibility margins; fix electrode baseline, wet/wash discrimination and −30 °C to +80 °C drift compensation; measure LV 124 E-19 parked current against the µA-class target; resolve mA-class 01c ZCU allocation conflict (G-01); fix LIN NAD/LDF/wake-source ownership (G-10); confirm manual switch and mechanical key fallback under ZCU reset (G-11); set production DID/RID/DTC numbers and `0x29` authentication levels.

---

## References

1. AUTOSAR. [AUTOSAR CP R26-11 release](https://www.autosar.org/standards/classic-platform/r26-11/) and [AUTOSAR_CP_EXP_LayeredSoftwareArchitecture R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf) (accessed 2026-12-26).
2. AUTOSAR. [AUTOSAR_CP_SWS_E2ETransformer R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_E2ETransformer.pdf) and [AUTOSAR_FO_PRS_E2EProtocol R24-11](https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_PRS_E2EProtocol.pdf) (accessed 2026-12-26).
3. IEEE SA. [IEEE 802.15.4z-2020 — Enhanced UWB PHY and Associated Ranging Techniques](https://standards.ieee.org/ieee/802.15.4z/10230/) and [IEEE 802.15 TG4z scope](https://www.ieee802.org/15/pub/TG4z.html) (accessed 2026-12-26).
4. Keysight. [UWB PEPS functional test solution 5992-1964](https://www.keysight.com/us/en/assets/7018-05519/brochures/5992-1964.pdf) — LF/RKE relay attack up to 100 m, UWB >500 MHz bandwidth and <2 ns pulses, ≈±2 mm TOF accuracy (accessed 2026-12-26).
5. European Patent Office. [EP2800068 A2, relay attack prevention for PEPS using UWB](https://data.epo.org/publication-server/rest/v1.2/publication-dates/20141105/patents/EP2800068NWA2/document.pdf) (accessed 2026-12-26).
6. IEEE. [Enhancing Security of HRP UWB Ranging System (2024)](https://ieeexplore.ieee.org/document/10663712) — physical-layer distance-reduction ("ghost peak") attacks and 98.34 % average outdoor LOS detection rate with a dedicated countermeasure (accessed 2026-12-26).
7. UNECE. [UN Regulation No. 116 Rev.1](https://unece.org/sites/default/files/2023-09/R116r1e.pdf), [R116 Amendment 10 (digital-key / close-proximity provisions)](https://unece.org/sites/default/files/2023-02/R116am10e.pdf) and [R116 Amendment 6 (para 1.9 radio-frequency exclusion)](https://www.unece.org/fileadmin/DAM/trans/main/wp29/wp29regs/2019/E-ECE-324-Rev.2-Add.115-Amend.6.pdf) (accessed 2026-12-26).
8. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R24-11](https://autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) (accessed 2026-12-26).
9. AUTOSAR. [AUTOSAR_CP_SWS_SecureOnboardCommunication R25-11](https://www.autosar.org/fileadmin/standards/R25-11/CP/AUTOSAR_CP_SWS_SecureOnboardCommunication.pdf) — DataToAuthenticator, SecuredPDU, Freshness Manager (accessed 2026-12-26).
10. AUTOSAR. [AUTOSAR_CP_SWS_DiagnosticEventManager R24-11](https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_DiagnosticEventManager.pdf) (accessed 2026-12-26).
11. ISO. [ISO 14229-1:2026 — Unified diagnostic services application layer](https://www.iso.org/standard/87962.html) (`0x27` SecurityAccess vs `0x29` Authentication) and [ISO 13400 — DoIP](https://www.iso.org/standard/78177.html) (accessed 2026-12-26).
12. ISO. [ISO 14229-7:2022 — UDSonLIN](https://www.iso.org/standard/81381.html), [ISO 14229-7 sample](https://cdn.standards.iteh.ai/samples/61221/bad8039520e34b67b92d9f6150f0a100/ISO-14229-7-2015.pdf) and [UDSonLIN diagnostic transport and NAD reference](https://uds.readthedocs.io/en/latest/pages/knowledge_base/lin.html) (accessed 2026-12-26).
13. LIN-CiA. [LIN 2.2A specification](https://lin-cia.org/fileadmin/microsites/lin-cia.org/resources/documents/LIN_2.2A.pdf) and [LIN 2.2A mirror](https://cs-group.de/wp-content/uploads/2016/11/LIN_Specification_Package_2.2A.pdf) (accessed 2026-12-26).
14. ISO. [ISO 17987-3:2025 — LIN protocol specification](https://www.iso.org/standard/85127.html) (accessed 2026-12-26).
15. TI. [LIN protocol overview SLLA383](https://www.ti.com/lit/pdf/slla383) (accessed 2026-12-26).
16. ISO. [ISO 16750-2:2023 — Electrical loads](https://www.iso.org/standard/76119.html) and [public preview of ISO 16750-2:2023 clauses 4.2–4.7](https://cdn.standards.iteh.ai/samples/76119/f42b46cc6aef47daa9c6612e225b6f35/ISO-16750-2-2023.pdf) (accessed 2026-12-26).
17. LV 124. [Electric and electronic components in motor vehicles up to 3.5 t, Part I (12 V), E-01..E-23](http://www.etest-emc.com/uploads/soft/250506/LV124-12013.pdf) (accessed 2026-12-26).
18. TI. [Low quiescent-current automotive design note SSZT115](https://www.ti.com/lit/ta/sszt115/sszt115.pdf), [low-IQ LDO portfolio SPRT821A](https://www.ti.com/lit/po/sprt821a/sprt821a.pdf) and [PAAT smart eFuse switch SLVAFN1](https://www.ti.com/document-viewer/lit/html/SLVAFN1/GUID-5E54AC1F-2A51-466F-A622-F98558154571) (accessed 2026-12-26).
19. QC/T 1210-2024. [Automotive power-operated door, window, sunroof and tailgate technical requirements](https://www.chinesestandard.net/PDF.aspx/QCT1210-2024) — paras 4.1 (9–16 V, −30 °C to 80 °C) and 4.2.4 (tailgate ≤50 N strip, ≤150 N bottom) (accessed 2026-12-26).
20. ISO/SAE. [ISO/SAE 21434:2021 — Road vehicles, cybersecurity engineering](https://www.iso.org/standard/70918.html); UNECE [UN R155](https://unece.org/sites/default/files/2023-04/R155r1e.pdf) and [Transport Canada immobiliser and UN R97/R116/R162 equivalence background](https://tc.canada.ca/en/corporate-services/consultations/updating-canada-s-theft-protection-options-new-vehicles/background-vehicle-immobilizers) (accessed 2026-12-26).
21. IJSART. [ISO 26262 power-window HARA case study](https://ijsart.com/public/storage/paper/pdf/IJSARTV10I898392.pdf) — ASIL A for "avoid unintended closing" (accessed 2026-12-26).
22. ISO. [ISO 26262-9:2018 — ASIL-oriented and safety-oriented analyses (Clause 5.4.9 / Table 1)](https://www.iso.org/standard/68391.html) and [ISO 26262-4:2018 — product development at the system level](https://www.iso.org/standard/68386.html?browse=ics) (accessed 2026-12-26).
23. UNECE. [UN R156 01 series — Software updates and software update management systems (in force 2026-06-04)](https://unece.org/sites/default/files/2024-06/R156r1e.pdf) (accessed 2026-12-26).
24. EUR-Lex / UNECE. [UN Regulation No. 21, para 5.8.3 auto-reversing requirements](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX%3A42008X0716%2801%29) and [GB 11552-2009, interior fittings and electric window/roof operation](https://law.resource.org/pub/cn/ibr/gb.11552.c.2009.pdf) (accessed 2026-12-26).
25. NHTSA / eCFR. [NHTSA interpretation on power liftgates and FMVSS No. 118](https://www.nhtsa.gov/interpretations/powerliftgate) and [49 CFR 571.118 S5.1, S5.2, S8.1](https://www.law.cornell.edu/cfr/text/49/571.118) (accessed 2026-12-26).

**Repository baseline (relative links, accessed 2026-12-26):** [Protocol](../../../docs/SDV_VMODEL_DEEP_RESEARCH_PROTOCOL.md) · [Decomposition standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) · [01d hub](../README.md) · [D4 domain derivation](../domains/04-body-comfort-lighting.md) · [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) · [Canonical master catalogue](../../01c-sdv-zonal-architecture/ecu-master-catalogue.md) · [D4 01c derivation](../../01c-sdv-zonal-architecture/domains/04-body-comfort-lighting.md) · [BCM sibling dossier](./ecu-bd-bcm.md) · [PEPS sibling dossier](./ecu-bd-peps.md).

