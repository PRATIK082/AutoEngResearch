# ECU-BD-SG Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-sg.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-sg.md).

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites canonical existing IDs. `REQ-SG-*` IDs are dossier-local derivations that **trace to** (never replace) canonical `REQ-BODY-*`, `REQ-BD-*` and `REQ-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SG-FN-001` | SYS.1 | The ECU shall compute a target tint from rear-facing glare and forward ambient illuminance, cross-checked against `AmbientLux` from `ECU-BD-RLS`, and apply a bounded voltage ramp with hysteresis to electrochromic mirrors and privacy glass. | Reduce discomfort glare without overshoot or banding. | QM / P1 | `REQ-BD-FN-001`, `REQ-BD-IF-003`, [Ref 4, Ref 5, Ref 6] | Optical darkroom glare sweep and LIN trace | `UC-SG-01`, `UC-SG-04` |
| `REQ-SG-FN-002` | SWE.1 | The ECU shall coordinate privacy-glass tint with `ECU-BD-SRF` sunroof and `ECU-BD-SUNSH` sunshade state via `ZCU-FL` policy and shall honour driver manual override according to dialogue-management ergonomics. | Coherent cabin shading and predictable driver control. | QM / P1 | `REQ-BD-CF-001`, [Ref 12] | HIL coordination matrix and HMI override test | `UC-SG-02` |
| `REQ-SG-FN-003` | SWE.1 | On HV tint driver fault, insulation/leakage fault, ramp stall, LIN timeout or over-temperature, the ECU shall discharge the electrochromic cell to clear (0 V) and report a Dem event with snapshot. | Fail-clear preserves maximum rearward and outward visibility. | QM / P1 | `REQ-BD-DI-003`, `REQ-BD-IF-003`, [Ref 2] | Fault injection on driver, insulation and LIN; optical transmittance check | `UC-SG-03` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SG-PT-001` | SYS.2 | Ambient/glare acquisition and target-tint decision shall complete within 50 ms *(illustrative)*; ramp duration and switching time shall be verified with ISO 11983:2025 test methods [Ref 2], and fast discharge to clear shall complete within the calibrated safety visibility budget *(illustrative 1 s)*. | Separate fast decision from cell switching physics. | QM / P1 | `REQ-BD-PT-001`, [Ref 2] | Timestamped LIN trace plus ISO 11983 switching-time bench | `UC-SG-01`, `UC-SG-03` |
| `REQ-SG-PT-002` | SWE.2 | `SWC-SG-AMBIENT-IN` shall run in a 20 ms cyclic task, `SWC-SG-TINT-RAMP` in a 20 ms task and `SWC-SG-DIAG` in a 50 ms task with WCET <=30 % of each period *(illustrative)*; LIN 2.2A responders run at 19.2 kbit/s typical within 1–20 kbit/s [Ref 7, Ref 8]. | Deterministic comfort scheduling without blocking fail-clear. | QM / P2 | `REQ-BD-PT-003`, [Ref 7] | WCET target measurement and LIN schedule audit | `UC-SG-01`, `UC-SG-06` |
| `REQ-SG-PT-003` | NFR | Smart-glass-attributable parked current shall target <100 µA per 12 V ECU *(sourced OEM target)* and <500 µA at 24 V with periodic ambient-sensing wake duty budgeted separately *(assumption)*; verify with LV 124 E-19 after 2 h soak [Ref 11, D4 web-evidence G-01](../web-evidence/04-body-comfort-lighting.md). | Replace superseded mA-class parked-current targets. | QM / P2 | `REQ-BD-PT-004`, `REQ-BD-EN-002`, G-01 | E-19 closed-circuit bench measurement over 2 h soak | `UC-SG-05` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SG-SF-001` | SYS.1 | Because the catalogue class is QM, no ISO 26262 safety goal is allocated to `ECU-BD-SG`; the **visibility preservation policy** requires that a single-point fault in tint control shall not leave the mirror or privacy glass darker than the fail-clear state *(assumption pending OEM HARA review)*. | Maintain driver rearward visibility under fault; avoid unsupported ASIL claim. | QM *(catalogue baseline)* / P1 | `REQ-BD-SF-001`, ISO 26262 concept boundary [Ref 14], SOTIF [Ref 13] | OEM HARA confirmation and fail-clear bench test | `UC-SG-03` |
| `REQ-SG-SF-002` | SYS.2 | TSR *(QM robustness)*: tint driver command shall pass checksum/counter and range validation; an SBC independent watchdog and hardware discharge path shall force clear state on MCU fault without software intervention. | Bounded failure mode with independent hardware discharge. | QM / P1 | `REQ-BD-SF-004`, `REQ-BD-IF-003` | Watchdog kick-out and hardware discharge test | `UC-SG-03` |
| `REQ-SG-SF-003` | SWE.1 | SSR *(QM robustness)*: a `ShedCommand` shall never leave a partially darkened cell latched, and loss of `AmbientLux` or glare sensor frames shall not command darker tint; Dem reports invalid sensor or driver state. | Fail-clear on communication and power-mode loss. | QM / P1 | `REQ-BD-SF-003`, `REQ-BD-EN-004` | Unit fault injection and integration HIL | `UC-SG-04`, `UC-SG-05` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SG-SE-001` | SYS.2 | CAN FD tint-coordination I-PDUs shall be protected by SecOC MAC and freshness value through PduR/CSM where gateway-routed; LIN tint responder frames use checksum plus payload counter *(illustrative)* [Ref 3]. | Prevent forged privacy or glare commands. | Security P2 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC and LIN counter fault injection | `UC-SG-02` |
| `REQ-SG-SE-002` | SWE.1 | Protected diagnostic writes to tint-curve tables, glare thresholds and ramp limits shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM-backed storage with anti-rollback counter [Ref 8, Ref 9]. | Block unauthorised tint calibration that could impair visibility. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS authentication bypass and signed-rollback test | `UC-SG-06` |
| `REQ-SG-SE-003` | SWE.2 | The ECU shall reject unauthenticated DoIP routing activation, LIN NAD spoofing and SOME/IP service offers; security events shall be forwarded to `ECU-SY-SEC` without exposing key material. | Bound diagnostic and service attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Fuzz test on UDSonLIN NAD and service ports | `UC-SG-06` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SG-DI-001` | SYS.2 | The ECU shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP/CAN FD where gateway present and UDSonLIN `0x3C`/`0x3D` on the LIN cluster with P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 7, Ref 8]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-002` | UDS conformance and UDSonLIN multi-frame test | `UC-SG-06` |
| `REQ-SG-DI-002` | SWE.1 | On tint driver or sensor fault the ECU shall store a DTC snapshot of battery voltage, driver temperature, cell voltage/current, forward ambient lux, rear glare lux and last valid `TintLevel` *(illustrative)*. | Field root cause for optical/electrical intermittents. | QM / P2 | `REQ-BD-DI-003` | Fault injection plus `0x19` snapshot readback | `UC-SG-03`, `UC-SG-04` |
| `REQ-SG-DI-003` | SWE.3 | `0x31` RoutineControl shall cover tint-curve learn, glare-sensor offset learn and switching-cycle health check [Ref 2], storing pass/fail and checksum in NVM. | Traceable EOL and service calibration. | QM / P2 | `REQ-BD-DI-004`, [Ref 2, Ref 8] | EOL HIL plus calibration-corruption test | `UC-SG-06` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SG-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent privacy-glass, exterior-mirror and sunshade channels at a configuration gate; invalid CRC defaults to clear tint and automatic dimming disabled. | One binary family with deterministic fail-clear fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-004` | Variant matrix HIL and NVM CRC corruption test | `UC-SG-02`, `UC-SG-06` |
| `REQ-SG-CF-002` | SWE.2 | LDF, NAD tables, sensor offset maps and tint-driver voltage/current limits shall be variant-generated with CRC-protected calibration sets [Ref 7, Ref 8]. | Avoid frame collision and wrong cell drive limits. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004` | LDF static audit and calibration checksum check | `UC-SG-06` |
| `REQ-SG-CF-003` | SWE.2 | Market coding shall select regional privacy-glass and manual-override dialogue policy by data without forking ramp-control source code; `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 10, Ref 12]. | Regulatory and ergonomic compliance by configuration. | QM / P1 | `REQ-BD-CF-003`, `REQ-BD-EN-001` | Market-coding regression and 24 V bench test | `UC-SG-02`, `UC-SG-05` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SG-IF-001` | SYS.2 | CAN FD coordination I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, `E2EXf` via RTE and SecOC MAC + freshness where gateway-routed *(assumption)*. | Interoperable, tamper-evident zone communication. | QM / P2 | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-SG-02` |
| `REQ-SG-IF-002` | SWE.2 | LIN ambient/glare and tint-driver frames shall carry 1–8 data bytes with PID parity and enhanced checksum; diagnostic `0x3C`/`0x3D` uses classic checksum; tint frames add a payload counter *(illustrative)* [Ref 7, Ref 8]. | Detect stale or corrupted local sensor and driver data. | QM / P1 | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter injection | `UC-SG-01`, `UC-SG-06` |
| `REQ-SG-IF-003` | SWE.1 | `TintLevel`, `TintFaultBitmap` and `AmbientLuxStatus` over CAN FD / SOME-IP shall publish percent transmittance with explicit invalid/stale flags and a 500 ms *(illustrative)* heartbeat; loss of heartbeat shall discharge to clear. | Closed-loop status without stale-command hazards. | QM / P1 | `REQ-BD-IF-002`, `REQ-BD-IF-003` | SiL service-loss test | `UC-SG-03`, `UC-SG-04` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-SG-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 supply code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start and load dump test A or B per vehicle electrical architecture; 24 V `VAR-CVAN-001` uses code E 10–32 V [Ref 10]. | Electrical stress survival without latched dark tint. | QM / P1 | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification and functional status check | `UC-SG-05` |
| `REQ-SG-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 11]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 10]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC test reports | `UC-SG-03` |
| `REQ-SG-EN-003` | HWE | Electrochromic cell and driver shall be qualified with ISO 11983:2025 test methods (luminous transmittance, switching time, haze, insulation resistance, humidity, low temperature, colour uniformity, switching cycles, radiation durability) and GB/T 46023.1-2025 for organic electrochromic glazing [Ref 2, Ref 3]; driver derates at 105 °C and clears at 125 °C *(illustrative)*. | Prevent optical degradation, leakage and thermal damage. | QM / P1 | `REQ-BD-EN-003`, [Ref 2, Ref 3] | Optical/climatic chamber and insulation-resistance test | `UC-SG-03` |

---
