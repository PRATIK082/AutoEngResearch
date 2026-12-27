# ECU-BD-COL Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-col.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-col.md).

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical existing ID. `REQ-COL-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-COL-FN-001` | SYS.1 | The column-control function shall scan stalk and wheel switches with debounce and mutual-exclusion plausibility, encode `StalkEvent` and publish E2E-protected commands to lamp, wiper and powertrain consumers within 20 ms *(illustrative)*; a matrix fault shall suppress all commands. | Prevent phantom driver commands and bound input latency. | ASIL-B *(illustrative)* | `REQ-BD-FN-001`, `REQ-BD-IF-001`, `REQ-BD-SF-003` | HIL switch-matrix fault injection and bus latency trace | `UC-COL-01`, `UC-COL-05` |
| `REQ-COL-FN-002` | SWE.1 | Power telescope/tilt shall operate only below a calibrated speed *(illustrative 5 km/h)* with valid stationary conditions, drive to Hall-confirmed target within 10 s *(illustrative)*, stop immediately on speed-interlock violation and stop/reverse on obstruction with bounded retries and cooldown *(illustrative: two retries, 3–10 min)*. | Prevent entrapment and unintended motion while driving. | QM / ASIL-B obstruction *(illustrative)* | `REQ-BODY-MIR-003` analogy, `REQ-BD-FN-002`, `REQ-BD-SF-002` [Ref 10, Ref 11] | HIL interlock matrix, obstruction test rod and thermal chamber | `UC-COL-03`, `UC-COL-04` |
| `REQ-COL-FN-003` | SYS.1 | Driver cancel, paddle and hands-on events shall be published as E2E-protected `DriverOverride` signals to `ECU-AD-CTRL` / `ECU-CH-EPS` / `ECU-PT-ECM` with fixed priority and shall never directly actuate steering or braking. | Preserve driver authority and ASIL-D chassis authority boundary. | ASIL-B *(illustrative)* | `REQ-BD-FN-004`, `REQ-BD-IF-004`, `REQ-BD-SF-004` [Ref 7, Ref 9] | HIL override timing and authority-boundary FFI review | `UC-COL-02` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-COL-PT-001` | SYS.2 | Obstruction current cut-off shall occur within 2 ms *(illustrative)* in hardware and software stop/reverse within 500 ms *(illustrative)*; `DriverOverride` issuance from validated switch receipt shall complete within 20 ms *(illustrative)*; speed-interlock motor stop within 50 ms *(illustrative)*. | Bound entrapment energy and driver override latency. | ASIL-B *(illustrative)* | `REQ-BD-PT-001`, `REQ-BD-SF-002` | Hardware current-step bench test and HIL timing measurement | `UC-COL-02`, `UC-COL-04` |
| `REQ-COL-PT-002` | SWE.2 | `SWC-BD-STALK-MUX` shall run in a 5 ms cyclic task, `SWC-BD-COL-ADJ` in a 5 ms task, `SWC-BD-DRV-OVERRIDE` in a 5 ms task and `SWC-BD-COL-DIAG` in a 10 ms task with WCET <= 30 % of each period *(illustrative)*; LIN commander schedule runs at 19.2 kbit/s typical within 1–20 kbit/s [Ref 6]. | Deterministic isolation of safety-relevant tasks. | ASIL-B *(illustrative)* | `REQ-BD-PT-003`, `REQ-BD-SF-003` | Target WCET measurement and schedule-table audit | `UC-COL-01`, `UC-COL-03` |
| `REQ-COL-PT-003` | NFR | Column-function-attributable parked current shall meet LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` (≤ 0.2 mA above `+40 °C`) for wake-capable supply [Ref 17]; per-ZCU allocation < 5 mA *(assumption)* requires OEM exemption reconciliation. | Prevent battery discharge during parking. | QM / P2 | `REQ-BD-PT-004`, `REQ-BD-EN-002` | E-19 bench measurement over 12 h | `UC-COL-01` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-COL-SF-001` | SYS.1 | Safety Goal: prevent column-adjust entrapment injury and phantom driver-override commands under single-point faults; ASIL determined by vehicle HARA, catalogue allocation ASIL-B *(illustrative)*; conservative obstruction target ≤ 100 N in the 4–200 mm zone by analogy to UN R21 / FMVSS 118 *(assumption pending OEM HARA)*. | ISO 26262 concept-phase goal for pinch and unintended-command hazards [Ref 8, Ref 9, Ref 10, Ref 11]. | ASIL-B *(illustrative)* | `REQ-BD-SF-001`, `HAZ-BD-001` | HARA/FTA/FMEA sign-off and obstruction force trace | `UC-COL-04`, `UC-COL-05` |
| `REQ-COL-SF-002` | SYS.2 | TSR: column motor enables shall use dual-inverted storage, E2E CRC + counter + Data-ID verification before actuation, and an SBC independent watchdog/hardware cut-off path; safe state = motor off at current position, all stalk/override outputs suppressed on matrix fault, Dem report. | Detect systematic/random faults and enforce FFI against QM comfort runnables per ISO 26262-9 [Ref 9]. | ASIL-B *(illustrative)* | `REQ-BD-SF-002`, `REQ-BD-SF-003`, `REQ-BD-SF-004` | Fault injection on CRC, counter, dual-word, matrix short and watchdog | `UC-COL-03`, `UC-COL-05` |
| `REQ-COL-SF-003` | SWE.1 | SSR: an absent heartbeat shall **not** assert column motor motion or ADAS cancel; speed above interlock threshold shall immediately halt adjustment; E2E/SecOC rejection or matrix short shall fail silent and report `Dem` immediately. | Fail-safe rather than fail-dangerous on communication or switch faults. | ASIL-B *(illustrative)* | `REQ-BD-IF-004`, `REQ-BD-SF-003` | Unit fault injection and integration HIL | `UC-COL-02`, `UC-COL-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-COL-SE-001` | SYS.2 | CAN FD `StalkEvent`, `DriverOverride` and `ColumnAdjCmd` I-PDUs shall be protected by SecOC MAC and freshness value through PduR/CSM; replay, MAC mismatch or freshness rollback shall be rejected and logged [Ref 5]. | Prevent spoofed driver override or unauthorised column motion. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC negative test with replayed and truncated MAC | `UC-COL-02` |
| `REQ-COL-SE-002` | SWE.1 | Protected diagnostic writes to travel limits, switch maps and obstruction thresholds shall require `0x27` SecurityAccess or `0x29` Authentication first; HSM-backed key storage with anti-rollback counter — `0x27` is SecurityAccess and `0x29` is Authentication in ISO 14229-1:2026 [Ref 12, Ref 13]. | Block unauthorised adjustment-range or override calibration. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS authentication-bypass and signed-rollback test | `UC-COL-06` |
| `REQ-COL-SE-003` | SWE.2 | Gateway shall reject unauthenticated DoIP routing activation and unauthenticated SOME/IP service offers; security events shall be forwarded to `ECU-SY-SEC` without exporting key material. | Bound external attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Penetration test on diagnostic and service ports | `UC-COL-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-COL-DI-001` | SYS.2 | The column function shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x2E`, `0x2F`, `0x31`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` at OSI layers 5–7 and `Dem` event/snapshot storage; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 12, Ref 14]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-003` | UDS conformance suite and timing measurement | `UC-COL-06` |
| `REQ-COL-DI-002` | SWE.2 | LIN column responders, where fitted, shall be reachable via UDSonLIN segmented transport on `0x3C`/`0x3D` with classic checksum, per-node NAD and functional NAD `0x7E` single-frame only; the commander shall detect schedule starvation [Ref 6, Ref 13, Ref 15]. | Reach column switch/Hall responder nodes. | QM / P1 | `REQ-BD-DI-002`, `REQ-BD-CF-002` | Gateway segmentation and starvation fault test | `UC-COL-06` |
| `REQ-COL-DI-003` | SWE.3 | DTCs shall store a snapshot of battery voltage, junction temperature, switch-matrix ADC code, motor current, Hall position, vehicle speed and SecOC/E2E failure counters; `0x31` RoutineControl shall cover Hall learn, switch-matrix self-test and obstruction threshold check *(DTC hex codes illustrative)* [Ref 12]. | Traceable diagnosis and EOL validation. | QM / P2 | `REQ-BD-DI-003`, `REQ-BD-SF-004` | Fault injection plus `0x19` snapshot readback | `UC-COL-04`, `UC-COL-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-COL-CF-001` | SYS.1 | Authenticated NVM coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent motors/paddles at a configuration gate rather than unconditional branching; invalid CRC defaults to manual-column safe coding and fail-silent overrides. | One binary across variants with deterministic fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix test and NVM CRC corruption test | `UC-COL-01`, `UC-COL-03` |
| `REQ-COL-CF-002` | SWE.2 | LDF, NAD tables, switch-map ADC windows, travel limits and obstruction trip curves shall be generated from the canonical D4 topology with unique NAD per responder and CRC-protected calibration sets [Ref 6, Ref 17]. | Avoid frame collision and calibration drift. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004` | LDF static audit and bus schedule trace | `UC-COL-01`, `UC-COL-06` |
| `REQ-COL-CF-003` | SWE.3 | Market coding shall select UN R121 / FMVSS 101 control-telltale policy and regional ADAS-override policy by data without forking safety mechanism source code; 24 V `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 7, Ref 16]. | Regulatory compliance by configuration. | QM / ASIL-B override *(illustrative)* | `REQ-BD-CF-003`, `REQ-BD-EN-001` | Market-coding regression and 24 V bench test | `UC-COL-02`, `UC-COL-03` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-COL-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, RTE-invoked `E2EXf` [Ref 4] and SecOC MAC + freshness value on `StalkEvent`, `DriverOverride` and `ColumnAdjCmd` [Ref 5]. | Interoperable, tamper-evident zone communication. | ASIL-B *(illustrative)* | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-COL-01`, `UC-COL-02` |
| `REQ-COL-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity and enhanced checksum for 2.x responders; `0x3C`/`0x3D` diagnostic frames always use classic checksum; safety-relevant override frames add a payload counter *(illustrative)* [Ref 6, Ref 15]. | Detect corrupted or stale switch and override data. | ASIL-B *(illustrative)* | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter fault injection | `UC-COL-02` |
| `REQ-COL-IF-003` | SWE.1 | `VehicleSpeed`, `GearState` and `DriverOverride` over CAN FD / SOME/IP + SD shall carry a sequence counter with MACsec on the backbone *(illustrative)*; timeout *(illustrative 300 ms; SD TTL 3 s assumption)*shall halt column adjustment and hold last safe position. | Preserve safe state on service loss. | ASIL-B *(illustrative)* | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Network fault injection and E2E status check | `UC-COL-03` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-COL-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B per vehicle architecture; 24 V variant uses code E 10–32 V [Ref 16]. | Electrical stress survival without unsafe column motion or phantom stalk events. | ASIL-B *(illustrative)* | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification and functional status check | `UC-COL-03` |
| `REQ-COL-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 17]; EMC shall be qualified separately under **UN R10 07 series** (30 V/m 20–2000 MHz >90%, 10 V/m 2000–6000 MHz >90% for ALSE/vehicle methods) and CISPR 25 because ISO 16750-2 excludes EMC [Ref 18, Ref 19, Ref 16]. | RF immunity must not generate phantom override or uncontrolled column travel. | QM / P1 | `REQ-BD-EN-002`, `REQ-BD-EN-005` | LV 124 and UN R10 EMC test reports | `UC-COL-01`, `UC-COL-03` |
| `REQ-COL-EN-003` | HWE | Column motor H-bridges shall derate on junction-temperature rise and cut off before thermal shutdown *(thresholds illustrative)*; outputs shall survive LV 124 E-22 3× nominal for 30 min at `Tmax` [Ref 17]. | Prevent thermal damage and sudden loss of position hold. | ASIL-B *(illustrative)* | `REQ-BD-EN-003`, `REQ-BD-SF-004` | Thermal chamber load test and current trip measurement | `UC-COL-03`, `UC-COL-04` |

---
