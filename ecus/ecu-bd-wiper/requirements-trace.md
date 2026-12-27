# ECU-BD-WIPER Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-wiper.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-wiper.md).

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-WIP-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-WIP-*`, `REQ-BODY-SYS-*` and `REQ-BD-*` IDs.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WIP-FN-001` | SYS.1 | Within 200 ms *(illustrative)* of a debounced stalk selection, the wiper control shall command Low (10–55 cycles/min) or High (≥45 cycles/min, ≥15 cycles/min separation) and the wipe field shall cover ≥98 % of vision area A and ≥80 % of vision area B. | Driver forward visibility in rain; EU wash/wipe type approval. | ASIL A *(canonical provisional)* / ASIL-B *(catalogue illustrative)* | `REQ-BODY-WIP-001`, `SCN-BODY-WIP-001` | HIL step response, bench sweep-frequency and wiper-field measurement, vehicle test | `UC-WIP-01` |
| `REQ-WIP-FN-002` | SWE.1 | In AUTO/Intermittent with valid RLS data, dwell shall decrease with rain intensity and sensitivity, continuous Low/High shall engage above calibrated thresholds, and wipers shall stop at the designated halting position between cycles; on RLS loss >1 s *(illustrative)* the system shall fall back to fixed-interval intermittent with manual modes retained. | Maintain visibility without driver distraction when the sensor degrades. | ASIL A *(canonical provisional)* / QM fallback | `REQ-BODY-WIP-002`, `REQ-BODY-WIP-006`, `SCN-BODY-WIP-003` | HIL rain-intensity sweep, LIN RLS loss injection, vehicle rain test | `UC-WIP-02` |
| `REQ-WIP-FN-003` | SWE.1 | On deselection or completion of a wash-wipe cycle, the control shall drive to the designated park or raised winter/service target using park switch and Hall/angle feedback, verify within a calibrated timeout *(illustrative 5 s)*, de-energise the motor and report Parked. | Wipers must rest outside the driver's field of view and be serviceable in snow. | ASIL A *(canonical provisional)* / ASIL-B *(catalogue illustrative)* | `REQ-BODY-WIP-003`, `REQ-BODY-WIP-008`, `SCN-BODY-WIP-004` | HIL park-timeout fault injection, bench position measurement, cold chamber | `UC-WIP-03` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WIP-PT-001` | SYS.2 | Stall detection-to-current-cut shall complete within 1 s *(illustrative)*, with hardware overcurrent cut-off independent of MCU software; 15 s stall withstand and 120 s dry wiping at −18 °C shall be met [Ref 2]. | Bound thermal and mechanical exposure while meeting type-approval endurance. | ASIL A *(canonical provisional)* / ASIL-B *(catalogue illustrative)* | `REQ-BODY-WIP-005`, `HAZ-BD-001` | Bench locked-rotor, cold-chamber dry wipe and HIL Hall/current injection | `UC-WIP-05` |
| `REQ-WIP-PT-002` | SWE.2 | `SWC-WIPER-SPEED` and `SWC-WIPER-PARK` shall run in a 10 ms cyclic task, `SWC-WIPER-STALL` in a 2 ms task with hardware comparator cut-off, and `SWC-WIPER-DIAG` in a 20 ms task, WCET <= 30 % of each period *(illustrative)*; LIN 2.2A commander 19.2 kbit/s typical [Ref 5]. | Deterministic isolation of stall and park safety loops. | ASIL A / QM | `REQ-BD-PT-003`, `REQ-BODY-WIP-001` | WCET measurement on target and LIN schedule audit | `UC-WIP-01`, `UC-WIP-05` |
| `REQ-WIP-PT-003` | NFR | Wiper-aggregate parked current shall target <100 µA per 12 V always-on node *(sourced target)* and LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 12]; wiper LIN slaves sleep after bus inactivity ≤10 s [Ref 5]. | Prevent battery discharge during parking. | QM / P2 | `REQ-BD-PT-004`, `REQ-BD-EN-002` | LV 124 E-19 12 h soak and LIN sleep trace | `UC-WIP-03`, `UC-WIP-06` |

### 3.3 Safety requirements (ISO 26262 / SOTIF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WIP-SF-001` | HAZ / SYS.1 | Safety Goal: preserve forward visibility by preventing unprotected motor stall, unintended motion and loss of park under single-point faults. Catalogue ASIL-B and canonical ASIL A are *(illustrative/provisional)* pending OEM HARA [Ref 8, Ref 9]. | ISO 26262 concept-phase safety goal for visibility-supporting actuation. | ASIL A *(canonical provisional)* / ASIL-B *(catalogue illustrative)* | `HAZ-BD-001`, `REQ-BODY-WIP-001`, `REQ-BODY-WIP-005` | HARA/FTA/FMEA and ISO 26262-9 DFA review | `UC-WIP-01`, `UC-WIP-05` |
| `REQ-WIP-SF-002` | SYS.2 | TSR: park switch and Hall/angle shall be independently plausibility-checked, H-bridge enable shall use dual-inverted storage with an SBC/hardware cut-off path, and safe state = motor off / park command / AUTO and wash inhibited [Ref 9]. | Detect random and systematic faults; ensure freedom from interference with QM comfort runnables [Ref 8]. | ASIL A *(canonical provisional)* / ASIL-B *(catalogue illustrative)* | `REQ-BODY-WIP-003`, `REQ-BODY-WIP-005`, `REQ-BD-SF-002` | Fault injection on Hall stuck, park switch, dual-word and watchdog | `UC-WIP-03`, `UC-WIP-05` |
| `REQ-WIP-SF-003` | SWE.1 | SSR: absent heartbeat shall not assert wiping; on Hall/current/RLS implausibility the control shall cut motor current, keep manual Low/High only where position feedback is valid, and report Dem. ISO 21448:2022 SOTIF shall cover rain-sensor misperformance and stall-detection blind spots [Ref 9]. | Fail-safe on sensor loss and intended-functionality insufficiency. | ASIL A *(canonical provisional)* / QM SOTIF | `REQ-BODY-WIP-005`, `REQ-BODY-WIP-006`, `REQ-BODY-WIP-010` | Unit fault injection, HIL RLS/LIN loss and optical-fouling SOTIF matrix | `UC-WIP-02`, `UC-WIP-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WIP-SE-001` | SYS.2 | CAN FD wiper-mode, rain-mode and stalk I-PDUs shall be protected by SecOC MAC + freshness via PduR/CSM and E2EXf via RTE; replay or MAC mismatch shall be rejected without unintended motor motion and logged [Ref 6]. | Prevent spoofed stall or continuous wiping commands. | Security P2 *(assumption)* | `REQ-BD-SE-002`, `REQ-BODY-WIP-010` | SecOC replay and truncated-MAC negative test | `UC-WIP-01`, `UC-WIP-02` |
| `REQ-WIP-SE-002` | SWE.1 | Protected diagnostic actuator control (`0x2F`) and routines (`0x31`) that move wipers or pumps shall require `0x27` SecurityAccess or `0x29` Authentication plus standstill below 5 km/h *(illustrative)* and a 30 s actuation cap *(illustrative)* [Ref 7]. | Diagnostic motor override can injure or distract; bound misuse. | Security P1 *(assumption)* | `REQ-BODY-WIP-010`, `REQ-BD-SE-003` | UDS authentication bypass and speed-interlock test | `UC-WIP-06` |
| `REQ-WIP-SE-003` | SWE.2 | A/B software updates shall be signature-verified, preserve safe park defaults on rollback, and verify RXSWIN compatibility where type-approval-relevant software changes (UN R156 01 series) [Ref 10]. | Secure update lifecycle and regulatory integrity. | Security P1 *(assumption)* | `REQ-SY-OTA-SEC-003`, `REQ-BD-CF-004` | Signed-rollback test and RXSWIN integrity audit | `UC-WIP-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WIP-DI-001` | SYS.2 | The wiper control shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` at OSI layers 5–7 and `Dem` event/snapshot storage; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative)* [Ref 7]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BODY-WIP-010`, `REQ-BD-DI-001` | UDS conformance suite and timing measurement | `UC-WIP-06` |
| `REQ-WIP-DI-002` | SWE.2 | LIN RLS and wiper motor nodes shall be reachable via UDSonLIN `0x3C` master request / `0x3D` slave response with classic checksum, physical NAD `0x01`–`0x7D`, functional NAD `0x7E` single-frame only, `0x7F` broadcast and `0x00` go-to-sleep; stop the LIN schedule after sleep command [Ref 5, Ref 7]. | Reach sensor and mechatronic nodes for service and sleep. | QM / P1 | `REQ-BODY-WIP-006`, `REQ-BD-DI-002` | Gateway segmentation, NAD collision and starvation tests | `UC-WIP-06` |
| `REQ-WIP-DI-003` | SWE.3 | DTCs shall store supply voltage, motor current, Hall speed, park switch state, rain intensity, temperature and SecOC/E2E counters; `0x31` RoutineControl shall cover park learn and stall self-test with checksummed NVM result *(DTC hex codes illustrative)* [Ref 7]. | Traceable diagnosis of visibility faults and nuisance stalls. | QM / P2 | `REQ-BODY-WIP-006`, `REQ-BODY-WIP-010` | Fault injection plus `0x19` snapshot readback | `UC-WIP-02`, `UC-WIP-05` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WIP-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and gate absent rear wiper, RLS, winter park and headlamp-washer channels at a configuration gate; invalid CRC defaults to manual-only front wiping with AUTO inhibited. | One binary across variants with deterministic safe fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BODY-WIP-002` | Variant matrix test and NVM CRC corruption test | `UC-WIP-01`, `UC-WIP-02` |
| `REQ-WIP-CF-002` | SWE.2 | LDF, NAD table, schedule slots, rain-to-dwell map, park positions and stall current threshold shall be generated from the canonical D4 topology with CRC-protected calibration sets [Ref 5, Ref 7]. | Avoid frame collision and calibration drift. | ASIL A *(canonical provisional)* / QM | `REQ-BD-CF-002`, `REQ-BODY-WIP-006` | LDF static audit and rain-dwell sweep | `UC-WIP-02`, `UC-WIP-06` |
| `REQ-WIP-CF-003` | SWE.3 | Market coding shall select EU Regulation 2021/535 versus FMVSS/UNECE wash-wipe and headlamp-cleaner policy by data; `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 2, Ref 3, Ref 11]. | Regulatory compliance by configuration. | QM / P1 | `REQ-BD-CF-003`, `REQ-BODY-WIP-007` | Market-coding regression and 24 V bench test | `UC-WIP-04` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WIP-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, `E2EXf` via RTE and SecOC MAC + freshness on wiper/washer commands [Ref 6]. | Interoperable, tamper-evident zone communication. | ASIL A *(canonical provisional)* / QM | `REQ-BD-IF-001`, `REQ-BODY-WIP-010` | Bus trace with CRC/counter/MAC fault injection | `UC-WIP-01`, `UC-WIP-04` |
| `REQ-WIP-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity, enhanced checksum for 2.x responders, classic checksum for `0x3C`/`0x3D`, and a payload counter on `RainIntensity` and `WiperCmd` frames *(illustrative)* [Ref 5, Ref 7]. | Detect corrupted or stale rain and motor-status data. | ASIL A *(canonical provisional)* / QM | `REQ-BD-IF-003`, `REQ-BODY-WIP-006` | LIN conformance and checksum/counter fault injection | `UC-WIP-02`, `UC-WIP-06` |
| `REQ-WIP-IF-003` | SWE.1 | `WiperCmd`, `RainIntensity`, `ParkSwitch` and `WasherPumpCmd` over SOME/IP/SD or CAN FD shall carry a sequence counter; timeout *(illustrative 500 ms LIN wiper node, 60 ms or 1 s LIN RLS per coded profile in [ECU-BD-RLS](./ecu-bd-rls.md), 300 ms CAN FD; SD TTL 3 s assumption)* shall force safe state [Ref 6]. | Safe degradation on service loss. | ASIL A *(canonical provisional)* / QM | `REQ-BD-IF-002`, `REQ-BD-IF-004`, `REQ-BODY-WIP-006` | Network fault injection and E2E status check | `UC-WIP-02`, `UC-WIP-05` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-WIP-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load-dump class A or B per vehicle architecture; 24 V variant uses code E 10–32 V [Ref 11]. | Electrical stress survival without unsafe motor run. | ASIL A *(canonical provisional)* / QM | `REQ-BD-EN-001`, `REQ-BODY-WIP-004` | ISO 16750-2 lab qualification and functional status check | `UC-WIP-04`, `UC-WIP-05` |
| `REQ-WIP-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 12]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 11]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC test reports | `UC-WIP-05` |
| `REQ-WIP-EN-003` | HWE | Motor, linkage and H-bridge shall withstand 15 s stall and 120 s dry wiping at −18 °C, compensate PWM duty over 9–16 V, and apply I2t thermal derate and cooldown *(150 °C shutdown illustrative)* [Ref 2, Ref 4]. | Preserve wiping in winter and protect against thermal overload. | ASIL A *(canonical provisional)* / QM | `REQ-BODY-WIP-005`, `REQ-BD-EN-003` | Cold chamber, locked-rotor bench and voltage sweep | `UC-WIP-01`, `UC-WIP-05` |

---
