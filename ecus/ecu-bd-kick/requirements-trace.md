# ECU-BD-KICK Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-kick.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-kick.md).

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
