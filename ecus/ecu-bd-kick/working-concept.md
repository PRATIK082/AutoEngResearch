# ECU-BD-KICK Working Concept

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-kick.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-kick.md).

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
