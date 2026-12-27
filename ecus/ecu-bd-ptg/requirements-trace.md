# ECU-BD-PTG Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-ptg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-ptg.md).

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
