# ECU-BD-IL Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-il.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-il.md).

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-IL-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-INT-*` / `REQ-BODY-EXT-*` / `REQ-BD-*` IDs.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-IL-FN-001` | SYS.1 | On an authorised unlock or debounced ajar event with ignition OFF, the IL shall energise dome, courtesy and footwell lamps within 200 ms *(illustrative)* and extinguish them after the calibrated exit delay unless cancelled by ignition ON or central lock. | Safe entry and exit in darkness. | QM / P1 | `REQ-BODY-INT-001`, `SCN-BODY-INT-001`, `SCN-BODY-INT-004` | HIL timing and door/lock state matrix, vehicle test | `UC-IL-01` |
| `REQ-IL-FN-002` | SWE.1 | The IL shall ramp brightness between off and target in calibrated steps (~0.5 s fade-in, ~3 s fade-out, *illustrative*), reverse from the instantaneous level on interruption without a step, and give reading/demand requests precedence over courtesy fade-out. | Protects night dark adaptation and prevents in-use lamp blackout. | QM / P2 | `REQ-BODY-INT-002`, `REQ-BODY-INT-003`, `SCN-BODY-INT-002` | Photodiode ramp bench measurement, HIL fade-interruption test | `UC-IL-02`, `UC-IL-03` |
| `REQ-IL-FN-003` | SWE.1 | The IL shall bound every lamp-on cause with a battery-rundown timeout (*illustrative 10 min*, ignition OFF) and execute `ShedCommand` by shedding ambient before courtesy/reading groups. | Prevents flat battery from a stuck lamp. | QM / P1 | `REQ-BODY-INT-004`, `REQ-BODY-INT-008`, `REQ-BD-EN-004` | HIL simulated-clock timer test, 72 h soak and bench drain | `UC-IL-04`, `UC-IL-05` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-IL-PT-001` | SYS.2 | Lamp response after validated wake shall complete within 200 ms *(illustrative)*; LIN cluster sleep after last request release within 2 s *(illustrative)* and LIN node sleep after bus inactivity within 4 s and no later than 10 s [Ref 5]. | Wake responsiveness versus parked-current budget. | QM / P2 | `REQ-BODY-INT-009`, `REQ-BODY-EXT-025` | HIL wake/sleep timing trace and LIN bus inactivity measurement | `UC-IL-01`, `UC-IL-04` |
| `REQ-IL-PT-002` | SWE.2 | `SWC-IL-DIM` shall run in a 10 ms cyclic task and `SWC-IL-DIAG` in a 20 ms task with WCET <= 30 % of each period *(illustrative)*; LIN commander schedule runs at 19.2 kbit/s typical within 1–20 kbit/s [Ref 5, Ref 2]. | Deterministic fade and supervision timing. | QM / P2 | `REQ-BODY-INT-006`, `REQ-BD-PT-003` | WCET measurement on target and LIN schedule audit | `UC-IL-02`, `UC-IL-06` |
| `REQ-IL-PT-003` | NFR | IL-attributable parked current shall target <100 µA per 12 V always-on ECU *(sourced target)* and LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` [Ref 9]; per-node LIN sleep <= 60 µA *(illustrative)* shall be reconciled with the whole-vehicle budget [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) G-01. | Prevent battery discharge during parking. | QM / P2 | `REQ-BODY-INT-009`, `REQ-BODY-SYS-005`, `REQ-BD-PT-004` | LV 124 E-19 measurement after 2 h soak | `UC-IL-04` |

### 3.3 Safety requirements (ISO 26262 / SOTIF)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-IL-SF-001` | HAZ | Hazard analysis of unintended interior illumination and glare/distraction shall be documented under ISO 26262-9 / ISO 21448:2022; catalogued ASIL is QM *(illustrative pending OEM HARA and SOTIF analysis)*. | Separate functional safety from intended-functionality glare risk. | QM *(illustrative)* / SOTIF P2 | `HAZ-BD-001`, `REQ-BD-SF-001` | HARA/SOTIF hazard workshop and FMEA sign-off | `UC-IL-04` |
| `REQ-IL-SF-002` | SYS.2 | PWM outputs shall hold the defined idle/OFF state during MCU reset and before initialisation, and a corrupted NVM coding dataset shall default all interior outputs OFF with a Dem event. | Deterministic safe output on reset and storage fault. | QM / P1 | `REQ-BODY-INT-006`, `REQ-BODY-INT-010` | Reset pin/fault injection and NVM CRC corruption test | `UC-IL-05`, `UC-IL-06` |
| `REQ-IL-SF-003` | SWE.1 | On LIN/PWM hardware overcurrent or short circuit, the affected channel shall be cut back without disturbing other interior zones; undervoltage diagnostics shall be masked outside the validated supply window *(illustrative 9–16 V)* to avoid false faults. | Fault containment and no false DTC during cranking. | QM / P1 | `REQ-BODY-INT-007`, `REQ-BODY-INT-008` | Bench open/short injection and programmable-supply sweep | `UC-IL-05`, `UC-IL-06` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-IL-SE-001` | SYS.2 | CAN FD welcome/scene/state command I-PDUs shall be protected by SecOC MAC + freshness value through PduR/CSM and E2EXf CRC/counter/Data-ID via RTE; replay or MAC mismatch shall be rejected and logged [Ref 4, Ref 3]. | Authenticity and freshness of external scene requests. | Security P2 *(assumption)* | `REQ-BD-SE-002`, `REQ-BODY-EXT-029` | SecOC replay and truncated-MAC negative test | `UC-IL-04` |
| `REQ-IL-SE-002` | SWE.1 | Protected diagnostic writes (`0x2E` coding, `0x2F` output control, `0x31` fade routine) shall require `0x27` SecurityAccess or `0x29` Authentication first; diagnostic lamp actuation shall be limited to standstill and a calibrated time limit *(illustrative 30 s)* [Ref 2]. | Prevent unauthorised lamp override and coding drift. | Security P1 *(assumption)* | `REQ-BODY-INT-010`, `REQ-BD-SE-003` | UDS authentication bypass and speed-interlock test | `UC-IL-06` |
| `REQ-IL-SE-003` | SWE.2 | A/B software updates shall be signature-verified, preserve safe output defaults on rollback, and verify RXSWIN compatibility where type-approval-relevant software changes (UN R156 01 series) [Ref 8]. | Secure update lifecycle and regulatory integrity. | Security P1 *(assumption)* | `REQ-SY-OTA-SEC-003`, `REQ-BD-CF-004` | Signed-rollback test and RXSWIN integrity audit | `UC-IL-04` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-IL-DI-001` | SYS.2 | The IL shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` handling OSI layers 5–7 and `Dem` storing events and snapshots; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 2, Ref 4]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BODY-INT-010`, `REQ-BD-DI-001` | UDS conformance suite and timing measurement | `UC-IL-06` |
| `REQ-IL-DI-002` | SWE.2 | LIN RGB satellites shall be reachable via UDSonLIN segmented transport on `0x3C` master request / `0x3D` slave response with classic checksum; physical NAD `0x01`–`0x7D`, functional NAD `0x7E` single-frame only, `0x7F` broadcast and `0x00` go-to-sleep [Ref 2, Ref 5]. | Reach every lighting satellite and stop the cluster deterministically. | QM / P1 | `REQ-BODY-INT-009`, `REQ-BD-DI-002` | Gateway segmentation, NAD collision and starvation tests | `UC-IL-06` |
| `REQ-IL-DI-003` | SWE.3 | DTCs shall store battery voltage, junction temperature, output current, PWM duty and LIN node status snapshots; `0x31` RoutineControl shall cover ramp self-test and LIN node discovery with checksummed NVM result *(DTC hex codes illustrative)* [Ref 2, Ref 4]. | Traceable diagnosis and EOL validation. | QM / P2 | `REQ-BODY-INT-007`, `REQ-BODY-INT-010` | Fault injection plus `0x19` snapshot readback | `UC-IL-05`, `UC-IL-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-IL-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent PWM/LIN channels at a configuration gate rather than by unconditional branching; invalid CRC defaults to all-OFF safe coding. | One binary across variants with deterministic safe fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix test and NVM CRC corruption test | `UC-IL-01`, `UC-IL-04` |
| `REQ-IL-CF-002` | SWE.2 | LDF, NAD assignments, fade tables, PWM frequency and rundown timeout shall be generated from the canonical D4 topology with unique NAD per responder and CRC-protected calibration sets [Ref 5, Ref 2]. | Avoid frame collision and brightness drift. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004` | LDF static audit and brightness regression | `UC-IL-02`, `UC-IL-06` |
| `REQ-IL-CF-003` | SWE.3 | Market coding shall select day/night dimming and glare-limit scene policy by data, and `VAR-CVAN-001` shall select ISO 16750-2 code E supply limits [Ref 7]. | Regulatory and variant compliance by configuration. | QM / P2 | `REQ-BODY-INT-005`, `REQ-BD-CF-003` | Market-coding regression and 24 V bench test | `UC-IL-04`, `UC-IL-05` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-IL-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, `E2EXf` via RTE and SecOC MAC + freshness on welcome/scene/state commands [Ref 4, Ref 3]. | Interoperable, tamper-evident zone communication. | QM / P1 | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-IL-01`, `UC-IL-04` |
| `REQ-IL-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity, enhanced checksum for 2.x responders and classic checksum for diagnostic frames `0x3C`/`0x3D`; RGB intensity and fade fields shall carry a payload counter *(illustrative)* [Ref 5, Ref 2]. | Detect corrupted or stale lighting commands. | QM / P1 | `REQ-BODY-INT-006`, `REQ-BD-IF-003` | LIN conformance and checksum/counter injection | `UC-IL-02`, `UC-IL-06` |
| `REQ-IL-IF-003` | SWE.1 | `InteriorLampCmd`, `WelcomeEvent` and `ShedCommand` over SOME/IP + SD shall carry a sequence counter; timeout *(illustrative 300 ms; SD TTL 3 s assumption)* shall hold last safe local state or all-OFF for welcome [Ref 4]. | Preserve deterministic state on service loss. | QM / P1 | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Network fault injection and E2E status check | `UC-IL-04`, `UC-IL-05` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-IL-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load-dump test A or B per vehicle architecture; 24 V variant uses code E 10–32 V [Ref 7]. | Electrical stress survival without unsafe lamp state. | QM / P1 | `REQ-BODY-INT-008`, `REQ-BD-EN-001` | ISO 16750-2 lab qualification and functional status check | `UC-IL-05` |
| `REQ-IL-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 9]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 7]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC test reports | `UC-IL-05` |
| `REQ-IL-EN-003` | HWE | PWM high-side drivers shall operate over 9–16 V *(illustrative validated window)* with voltage-compensated duty, detect open load and short circuit, and derate on junction-temperature rise *(110 °C derate / 125 °C cut-back illustrative)* [Ref 10]. | Stable flicker-free brightness and thermal protection. | QM / P1 | `REQ-BODY-INT-006`, `REQ-BD-EN-003` | Thermal chamber, voltage sweep and photometric bench | `UC-IL-02`, `UC-IL-05` |

---
