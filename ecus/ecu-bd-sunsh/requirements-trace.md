# ECU-BD-SUNSH Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-sunsh.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-sunsh.md).

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and traces to canonical D4 IDs; `REQ-SUNSH-*` are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*`, `UC-BD-*` identifiers. Status gates: **Status**: Approved.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SUNSH-FN-001` | SYS.1 | On an authorised one-touch close command, the shade shall move under closed-loop Hall/current control and stop and reverse before squeezing force exceeds 100 N on a 4–200 mm test rod in the closing zone **Implements**: `DOM-BD-001`. | Normative anti-pinch protection (FMVSS 118 S5.1; UN R21 5.8.3.1.1; GB 11552 4.8.3.1; QC/T 1210-2024 4.2.2) [Ref 1, Ref 2, Ref 3, Ref 4, Ref 5]. | QM / ASIL-B if trap *(illustrative)* | `REQ-BD-FN-002`, `REQ-BODY-WIN-001`..`010`, `REQ-BODY-WIN-002`, `UC-BD-07` | Bench pinch-force test with 10 ± 0.5 N/mm and FMVSS 118 S8.1 rods, HIL, vehicle test | `UC-SUNSH-01` |
| `REQ-SUNSH-FN-002` | SWE.1 | After reversal, the shade shall open to at least the initial closing position, ≥50 mm more open (UN R21 / GB 11552), or ≥125 mm more open / 200 mm rod clearance (FMVSS 118 S5.2), as selected by market coding **Implements**: `REQ-SUNSH-FN-001`. | Guarantee usable clearance after a pinch event [Ref 1, Ref 2, Ref 3, Ref 4]. | QM / ASIL-B if trap *(illustrative)* | `REQ-BODY-WIN-002`, `REQ-BD-CF-003` | Rod-clearance bench test and market-coding regression | `UC-SUNSH-01` |
| `REQ-SUNSH-FN-003` | SWE.1 | On pinch-strip open/short, Hall no-progress, current-sense fault or LIN timeout, the function shall cut the H-bridge, disable one-touch auto-close, retain manual close *(illustrative)* and report a `Dem` event without disabling roof-panel anti-pinch in `ECU-BD-SRF`. | Fail-safe isolation without collateral loss of roof safety. | QM / ASIL-B if trap *(illustrative)* | `REQ-BD-SF-004`, `REQ-BD-DI-003`, `REQ-BD-IF-003` | Bench fault injection and HIL cross-function check | `UC-SUNSH-04` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SUNSH-PT-001` | SYS.2 | Detection-to-H-bridge cut-off ≤20 ms and reversal command ≤100 ms *(assumption)*, with anti-pinch loop executed in the 5 ms local safety task and WCET <= 30 % of period *(illustrative)*; regulations limit force and travel, not time [Ref 1, Ref 3]. | Close the reversal FTTI inside the roof I/O island [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3. | QM / ASIL-B if trap *(illustrative)* | `REQ-BD-PT-001`, `REQ-BD-PT-003`, `REQ-BD-SF-002` | HIL timing trace and worst-case WCET measurement | `UC-SUNSH-01`, `UC-SUNSH-02` |
| `REQ-SUNSH-PT-002` | SWE.2 | LIN 2.2A commander slots 20–100 ms with 150 ms frame timeout and 10–20 ms polling of the private roof motor sub-bus *(illustrative)*; LIN dominant wake pulse 250 µs–5 ms and ≤20 kbit/s / 8 data bytes are normative [Ref 12, Ref 13]. | Deterministic local communication and detection. | QM / P2 | `REQ-BD-PT-003`, `REQ-BD-IF-003` | LIN schedule trace and conformance test | `UC-SUNSH-03`, `UC-SUNSH-04` |
| `REQ-SUNSH-PT-003` | NFR | Shade-attributable parked current shall target <100 µA per 12 V ECU after 2 h soak (*sourced target* [D4 web-evidence](../web-evidence/04-body-comfort-lighting.md) §3, G-01); low-IQ LDO <3 µA typical *(sourced silicon class)* [Ref 17]; verify with LV 124 E-19 [Ref 16]. | Prevent battery discharge from the always-on roof node. | QM / P1 | `REQ-BD-PT-004`, `REQ-BD-EN-002` | E-19 bench measurement over 12 h after 2 h soak | `UC-SUNSH-03` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SUNSH-SF-001` | SYS.1 | Safety Goal: prevent trap/pinch injury from unintended shade closing; ASIL to be fixed by OEM HARA (published window HARA yields ASIL A [Ref 14]), with UN R21 / GB 11552 / FMVSS 118 performance criteria mapped into FSR/TSR [Ref 1, Ref 2, Ref 3] **Status**: Approved. | Separate regulatory performance conformance from ISO 26262 ASIL attribution (G-03). | QM / ASIL-A or B pending HARA *(illustrative)* | `REQ-BD-SF-001`, `HAZ-BD-001`, `REQ-BODY-WIN-002` | HARA/FTA/FMEA sign-off and regulatory witness test | `UC-SUNSH-01`, `UC-SUNSH-04` |
| `REQ-SUNSH-SF-002` | SYS.2 | TSR: pinch-strip + current + Hall plausibility with independent hardware comparator cut-off, dual-inverted H-bridge enable, E2E CRC + counter + Data-ID on `SunshadeCmd` and WdgM alive supervision; safe state = H-bridge off and shade open/stopped [Ref 9, Ref 22]. | Detect random and systematic faults and ensure freedom from interference with QM comfort runnables per ISO 26262-9 [Ref 22]. | QM / ASIL-B if trap *(illustrative)* | `REQ-BD-SF-002`, `REQ-BD-SF-003`, `REQ-BD-IF-004` | Fault injection on strip, current, CRC, counter and watchdog | `UC-SUNSH-01`, `UC-SUNSH-04` |
| `REQ-SUNSH-SF-003` | SWE.1 | SSR: an absent or invalid `SunshadeCmd` shall never assert closing motion; a pinch-strip fault shall always inhibit one-touch auto-close; the H-bridge comparator cut-off shall act without MCU software involvement **Implements**: `REQ-SUNSH-SF-002`. | Fail-safe rather than fail-dangerous on communication or sensor loss. | QM / ASIL-B if trap *(illustrative)* | `REQ-BD-SF-003`, `REQ-BD-SF-004` | Unit fault injection and HIL strip/comparator test | `UC-SUNSH-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SUNSH-SE-001` | SYS.2 | `SunshadeCmd` over CAN FD and LIN shall carry SecOC MAC + freshness (CAN FD) and E2E CRC + counter (LIN/RTE); replay, MAC mismatch or freshness rollback shall be rejected and logged [Ref 9, Ref 10]. | A forged close command can cause physical pinch injury. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC negative test with replayed and truncated MAC | `UC-SUNSH-01`, `UC-SUNSH-04` |
| `REQ-SUNSH-SE-002` | SWE.1 | Protected diagnostic writes to anti-pinch force thresholds, reversal travel and Hall calibration shall require `0x27` SecurityAccess or `0x29` Authentication first (ISO 14229-1:2026: `0x27` = SecurityAccess, `0x29` = Authentication); keys reside in HSM storage with anti-rollback [Ref 11, Ref 18]. | Block tampering that would defeat the 100 N limit. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS auth bypass test and signed-rollback test | `UC-SUNSH-05` |
| `REQ-SUNSH-SE-003` | SWE.2 | Diagnostic routing activation and SOME/IP service offers shall be authenticated; security events shall be forwarded to `ECU-SY-SEC` without exporting key material; OTA/RXSWIN shall comply with UN R156 01 series [Ref 18, Ref 23]. | Bound external attack surface and preserve update integrity. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Penetration test and update rollback test | `UC-SUNSH-05` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SUNSH-DI-001` | SYS.2 | The function shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x31`, `0x19`, `0x14` via the `ZCU-FL` Dcm/DoIP gateway with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 10, Ref 11]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002` | UDS conformance suite and timing measurement | `UC-SUNSH-05` |
| `REQ-SUNSH-DI-002` | SWE.2 | Roof node diagnostics shall use `0x3C` master request / `0x3D` slave response with NAD 0x00 reserved for go-to-sleep, 0x01–0x7D physical, 0x7E functional single-frame only and classic checksum; commander shall detect schedule starvation [Ref 11, Ref 12, Ref 13]. | Reach the roof motor node for pinch calibration and fault readback. | QM / P1 | `REQ-BD-DI-002`, `REQ-BD-CF-002` | UDSonLIN segmentation and starvation fault test | `UC-SUNSH-05` |
| `REQ-SUNSH-DI-003` | SWE.3 | DTCs shall snapshot battery voltage, ambient/junction temperature, motor current, Hall position, pinch-strip status and reversal distance; `0x31` RoutineControl shall cover pinch-strip self-test, end-stop learning and reversal travel check with checksummed NVM result *(DTC hex codes illustrative)* [Ref 10, Ref 11]. | Traceable field diagnosis and regulatory EOL witness. | QM / P2 | `REQ-BD-DI-003`, `REQ-BD-DI-004` | Fault injection plus `0x19` snapshot readback | `UC-SUNSH-01`, `UC-SUNSH-04` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SUNSH-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` through a configuration gate that disables absent motors/strips at init; invalid CRC defaults to H-bridge safe-off with no auto-close. | One binary across variants and deterministic safe fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix and NVM CRC corruption test | `UC-SUNSH-03` |
| `REQ-SUNSH-CF-002` | SWE.2 | LDF, NAD tables, Hall travel scale, current/temperature compensation curves and market reversal policy (UN R21 / GB 11552 ≥50 mm vs FMVSS 118 S5.2 ≥125 mm or 200 mm rod clearance) shall be CRC-protected data sets generated from canonical D4 topology [Ref 1, Ref 2, Ref 3, Ref 4, Ref 12]. | Regulatory compliance by configuration without forking reversal mechanism source. | QM / ASIL-B if trap *(illustrative)* | `REQ-BD-CF-002`, `REQ-BD-CF-004` | LDF static audit and market-coding regression | `UC-SUNSH-01`, `UC-SUNSH-05` |
| `REQ-SUNSH-CF-003` | SWE.3 | 24 V `VAR-CVAN-001` shall select ISO 16750-2 code E limits (10–32 V, 36 V / 60 min) rather than 9–16 V QC/T 1210-2024 or 12 V code A limits [Ref 5, Ref 15]. | Prevent mis-qualified electrical stress limits. | QM / P2 | `REQ-BD-EN-001`, `REQ-BD-CF-003` | 24 V bench supply and coding check | `UC-SUNSH-03` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SUNSH-IF-001` | SYS.2 | CAN FD `SunshadeCmd`, `SunshadeStatus`, `PinchEvent` and `VehicleState` I-PDUs shall use little-endian byte order unless a service contract states otherwise, RTE-invoked `E2EXf` CRC/counter/Data-ID [Ref 9] and SecOC MAC + freshness on close commands [Ref 10]. | Interoperable, tamper-evident zone communication. | QM / ASIL-B interface *(illustrative)* | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-SUNSH-01` |
| `REQ-SUNSH-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity, enhanced checksum for 2.x responders and classic checksum for `0x3C`/`0x3D`; `SunshadeCmd` and `PinchReverse` add a payload counter *(illustrative)* [Ref 12, Ref 13]. | Detect corrupted or stale local roof data. | QM / ASIL-B interface *(illustrative)* | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter fault injection | `UC-SUNSH-01`, `UC-SUNSH-05` |
| `REQ-SUNSH-IF-003` | SWE.1 | `RoofPanelState` (`ECU-BD-SRF`), `TintLevel` (`ECU-BD-SG`) and `VehicleState`/`ShedCommand` over SOME/IP + SD shall carry a sequence counter with MACsec on the backbone *(illustrative)*; 300 ms timeout *(illustrative)* shall hold shade stopped/open; E2E-valid `CrashUnlockReq` from `ECU-BD-BCM` inhibits all closing motion. | Preserve safe state on service loss and post-crash escape. | QM / ASIL-B interface *(illustrative)* | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Network fault injection and E2E status check | `UC-SUNSH-03` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SUNSH-EN-001` | HWE | Anti-pinch function shall operate over 9–16 V and −30 °C to +80 °C and discriminate road bumps from pinch [Ref 5]; hardware shall meet ISO 16750-2:2023 code A 6–16 V, 18 V / 60 min, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient and load dump test A or B; 24 V variant uses code E 10–32 V [Ref 15]. | Electrical stress survival without unsafe output state. | QM / ASIL-B if trap *(illustrative)* | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification, environmental chamber and functional status check | `UC-SUNSH-02`, `UC-SUNSH-03` |
| `REQ-SUNSH-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 16]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 15]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC test reports | `UC-SUNSH-02`, `UC-SUNSH-03` |
| `REQ-SUNSH-EN-003` | HWE | H-bridge and motor driver shall derate on junction-temperature rise and cut back before thermal shutdown *(derate 110 °C / cut-off 125 °C illustrative)*, survive LV 124 E-22 3× nominal for 30 min at `Tmax` [Ref 16], and provide hardware comparator current cut-off independent of MCU software. | Prevent thermal damage and preserve anti-pinch actuation. | QM / ASIL-B if trap *(illustrative)* | `REQ-BD-EN-003`, `REQ-BD-SF-004` | Thermal chamber load test and comparator trip measurement | `UC-SUNSH-01`, `UC-SUNSH-04` |

---
