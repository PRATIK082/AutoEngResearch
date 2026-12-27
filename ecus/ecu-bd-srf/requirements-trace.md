# ECU-BD-SRF Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-srf.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-srf.md).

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
