# ECU-BD-BCM Requirements Trace

> Canonical package generated from 01d dossier. Source of truth: [ecu-bd-bcm.md](../../book/01d-domain-ecu-vmodel/ecus/ecu-bd-bcm.md).

## 3. Mandatory Requirement Types (8 structured tables, 24 rows)

Every row follows the eight-column contract of [Requirement Decomposition Standard](../../../docs/REQUIREMENT_DECOMPOSITION_STANDARD.md) and cites a canonical existing ID. `REQ-BCM-*` IDs below are dossier-local derivations that **trace to** (never replace) the canonical `REQ-BODY-*`, `REQ-BD-*` and `REQ-*` identifiers.

### 3.1 Functional requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BCM-FN-001` | SYS.1 | On `CrashUnlockReq` with valid independent E2E check, the BCM shall bypass comfort authentication, command all latch unlocks, enable hazard and interior lamps and inhibit all closing motion within the safety FTTI *(illustrative 200 ms)*. | Post-crash escape and visibility dominate comfort policy. | ASIL-B *(illustrative)* | `REQ-BD-FN-004`, `REQ-BD-IF-004`, `UC-BD-10` | HIL crash fault injection and vehicle escape test | `UC-BCM-02` |
| `REQ-BCM-FN-002` | SWE.1 | Walk-away locking shall be suppressed whenever any latch reports `AJAR` or `AJAR_UNKNOWN`, or a key remains localised inside the interior zone; confirmed lock state shall be reported over CAN FD. | Prevent lock-in and lock-on-ajar. | QM / P1 (local veto ASIL A *(illustrative)*) | `REQ-BODY-DOOR-014`, `REQ-BD-FN-001`, `SCN-BODY-DOOR-021`, `SCN-BODY-DOOR-022` | HIL veto matrix with forced `AJAR_UNKNOWN` | `UC-BCM-01` |
| `REQ-BCM-FN-003` | SWE.1 | On loss of automatic lux/rain LIN frames or an open/short lamp output, the BCM shall command a compliant exterior lighting fallback and report a Dem event without disabling manual lamp control. | Preserve legal visibility under single faults. | ASIL-B *(illustrative)* | `REQ-BODY-EXT-011`, `REQ-BODY-EXT-012`, `REQ-BD-FN-003`, `UC-BD-04` | Bench lamp fault injection and HIL LIN timeout | `UC-BCM-05`, `UC-BCM-06` |

### 3.2 Performance and timing requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BCM-PT-001` | SYS.2 | Crash-unlock command issuance from E2E-valid receipt shall complete within 50 ms *(illustrative)* and the end-to-end escape path within FTTI <= 200 ms *(illustrative)*, with no dependence on `HPC-CENTRAL` or 1000BASE-T1 availability. | Bound the safety reaction inside the ZCU I/O island. | ASIL-B *(illustrative)* | `REQ-BD-PT-001`, `REQ-BD-SF-002`, `HAZ-BD-001` | HIL worst-case latency measurement with Ethernet severed | `UC-BCM-02` |
| `REQ-BCM-PT-002` | SWE.2 | `SWC-BCM-LAMP-EFUSE` shall run in a 5 ms cyclic task, `SWC-BCM-PWRMODE` in a 10 ms task, and `SWC-BCM-GW-DIAG` gateway in a 10 ms task with WCET <= 30 % of each period *(illustrative)*; LIN 2.2A commander schedules run at 19.2 kbit/s typical within 1–20 kbit/s [Ref 6, Ref 9]. | Deterministic isolation of safety-relevant tasks. | ASIL-B *(illustrative)* | `REQ-BD-PT-003`, `REQ-BD-SF-003` | WCET measurement on target and schedule-table audit | `UC-BCM-03`, `UC-BCM-05` |
| `REQ-BCM-PT-003` | NFR | BCM-attributable parked current shall meet LV 124 E-19 ≤ 0.1 mA averaged over 12 h at `T <= 40 °C` (≤ 0.2 mA above `+40 °C`) for wake-capable Terminal 30 supply [Ref 6]; per-ZCU allocation < 5 mA front-left *(assumption)* shall be reconciled against that limit. | Prevent battery discharge during parking. | QM / P2 | `REQ-BD-PT-004`, `REQ-BD-EN-002` | E-19 closed-circuit bench measurement over 12 h | `UC-BCM-08` |

### 3.3 Safety requirements (ISO 26262)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BCM-SF-001` | SYS.1 | Safety Goal: preserve emergency unlock, legal exterior lighting and safe power-mode state under single-point faults in the body control aggregate; ASIL determined by vehicle HARA, catalogue allocation ASIL-B *(illustrative)*. | ISO 26262 concept-phase safety goal derived from severity, exposure and controllability [Ref 7, Ref 8]. | ASIL-B *(illustrative)* | `REQ-BD-SF-001`, `HAZ-BD-001` | HARA review and FTA/FMEA sign-off | `UC-BCM-02`, `UC-BCM-05` |
| `REQ-BCM-SF-002` | SYS.2 | TSR: safety-relevant lock/lamp enables shall use dual-inverted storage, E2E CRC + counter + Data-ID verification before actuation, and an SBC independent watchdog/hardware cut-off path; safe state = lamps compliant low / unlock permitted / outputs off. | Detect systematic and random faults; ensure freedom from interference with QM comfort runnables per ISO 26262-9 coexistence rules [Ref 8]. | ASIL-B *(illustrative)* | `REQ-BD-SF-002`, `REQ-BD-SF-003`, `REQ-BD-SF-004` | Fault injection on CRC, counter, dual-word and watchdog | `UC-BCM-01`, `UC-BCM-02` |
| `REQ-BCM-SF-003` | SWE.1 | SSR: an absent heartbeat shall **not** assert crash unlock, and a `ShedCommand` shall never shed PEPS wake, confirmed lock state or emergency unlock; E2E/SecOC rejection shall hold last safe state and report `Dem` immediately. | Fail-safe rather than fail-dangerous on communication loss. | ASIL-B *(illustrative)* | `REQ-BD-IF-004`, `REQ-BD-EN-004`, `REQ-BD-SF-003` | Unit fault injection and integration HIL | `UC-BCM-02`, `UC-BCM-04` |

### 3.4 Security requirements (ISO/SAE 21434 / UN R155 / R156)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BCM-SE-001` | SYS.2 | CAN FD lock, power-mode and lighting command I-PDUs shall be protected by SecOC MAC and freshness value through PduR/CSM; replay, MAC mismatch or freshness rollback shall be rejected and logged [Ref 3]. | Authenticity and freshness of actor commands. | Security P1 *(assumption)* | `REQ-BD-SE-002`, `REQ-BD-IF-001` | SecOC negative test with replayed and truncated MAC | `UC-BCM-01` |
| `REQ-BCM-SE-002` | SWE.1 | Protected diagnostic writes to eFuse trip curves, shed order and lamp calibration shall require `0x27` SecurityAccess or `0x29` Authentication first; keys reside in HSM-backed storage with anti-rollback counter [Ref 4, Ref 5]. | Block unauthorised calibration and downgrade. | Security P1 *(assumption)* | `REQ-BD-SE-003`, `REQ-BD-CF-004` | UDS authentication bypass test and signed-rollback test | `UC-BCM-07` |
| `REQ-BCM-SE-003` | SWE.2 | The gateway shall reject unauthenticated DoIP routing activation, duplicate LIN NAD responses and unauthenticated SOME/IP service offers; security events shall be forwarded to `ECU-SY-SEC` without exporting key material. | Bound external attack surface. | Security P2 *(assumption)* | `REQ-BD-SE-004` | Penetration test on diagnostic and service ports | `UC-BCM-07`, `UC-BCM-08` |

### 3.5 Diagnostics requirements (UDS ISO 14229 / DoIP ISO 13400 / DTC / DID / RID)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BCM-DI-001` | SYS.2 | The BCM shall support UDS `0x10`, `0x3E`, `0x28`, `0x85`, `0x22`, `0x19`, `0x14` over DoIP/CAN FD with `Dcm` handling OSI layers 5–7 and `Dem` storing events and snapshots; P2Server 50 ms, P2* 5000 ms, S3Server 5000 ms *(illustrative calibration)* [Ref 4, Ref 5, Ref 9]. | Common EOL and service diagnostic baseline. | QM / P1 | `REQ-BD-DI-001`, `REQ-BD-DI-003` | UDS conformance suite and timing measurement | `UC-BCM-07` |
| `REQ-BCM-DI-002` | SWE.2 | LIN responders shall be reachable via UDSonLIN segmented transport on `0x3C` master request / `0x3D` slave response with classic checksum, per-node NAD and functional NAD `0x7E` single-frame only; the BCM gateway shall detect schedule starvation [Ref 6, Ref 9]. | Reach door, sensor and lighting slaves. | QM / P1 | `REQ-BD-DI-002`, `REQ-BD-CF-002` | Gateway segmentation and starvation fault test | `UC-BCM-07` |
| `REQ-BCM-DI-003` | SWE.3 | DTCs shall store a snapshot of battery voltage, ambient/junction temperature, output current, LIN node state and SecOC/E2E failure counters; `0x31` RoutineControl shall cover eFuse self-test and lamp calibration with checksummed NVM result *(DTC hex codes illustrative)* [Ref 4, Ref 5]. | Traceable diagnosis and EOL validation. | QM / P2 | `REQ-BD-DI-003`, `REQ-BD-DI-004` | Fault injection plus `0x19` snapshot readback | `UC-BCM-05`, `UC-BCM-08` |

### 3.6 Configuration and variant requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BCM-CF-001` | SYS.1 | Authenticated NVM variant coding shall select `VAR-CEV-001`, `VAR-PSUV-001` or `VAR-CVAN-001` and disable absent outputs at a configuration gate rather than by unconditional software branching; invalid CRC defaults to safe coding. | One binary across variants, deterministic safe fallback. | QM / P1 | `REQ-BD-CF-001`, `REQ-BD-CF-003` | Variant matrix test and NVM CRC corruption test | `UC-BCM-03`, `UC-BCM-05` |
| `REQ-BCM-CF-002` | SWE.2 | LIN Description Files (LDF), NAD tables, schedule tables and eFuse trip curves shall be generated from the canonical D4 topology with unique NAD per responder and CRC-protected calibration sets [Ref 6, Ref 9]. | Avoid frame collision and calibration drift. | QM / P1 | `REQ-BD-CF-002`, `REQ-BD-CF-004` | LDF static audit and bus schedule timing trace | `UC-BCM-07` |
| `REQ-BCM-CF-003` | SWE.3 | Market coding shall select UN R48 / UN R21 or FMVSS 101/118 telltale and lamp-fallback policy by data, without forking safety mechanism source code; 24 V `VAR-CVAN-001` shall select ISO 16750-2 code E limits [Ref 5]. | Regulatory compliance by configuration. | QM / ASIL-B *(illustrative)* | `REQ-BD-CF-003`, `REQ-BD-EN-001` | Market-coding regression and 24 V bench test | `UC-BCM-06` |

### 3.7 Interface requirements (signals, services, units, byte order, E2E)

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BCM-IF-001` | SYS.2 | CAN FD I-PDUs shall use ISO 11898-1/-2 frames, little-endian byte order unless a service contract states otherwise, `E2EXf` protection via RTE [Ref 2] and SecOC MAC + freshness value on lock, power-mode and lighting commands [Ref 3]. | Interoperable, tamper-evident zone communication. | ASIL-B *(illustrative)* | `REQ-BD-IF-001`, `REQ-BD-SE-002` | Bus trace with CRC/counter/MAC fault injection | `UC-BCM-01`, `UC-BCM-02` |
| `REQ-BCM-IF-002` | SWE.2 | LIN 2.2A signal frames shall carry 1–8 data bytes with PID parity, enhanced checksum for 2.x responders and classic checksum for diagnostic frames `0x3C`/`0x3D`; safety-relevant motion/lock frames add a payload counter *(illustrative)* [Ref 6, Ref 9]. | Detect corrupted or stale LIN data. | ASIL-B *(illustrative)* | `REQ-BD-IF-003`, `REQ-BD-PT-003` | LIN conformance and checksum/counter fault injection | `UC-BCM-01`, `UC-BCM-07` |
| `REQ-BCM-IF-003` | SWE.1 | `PowerModeState` and `ShedCommand` over SOME/IP + SD shall carry a sequence counter with MACsec on the backbone *(illustrative)*; timeout *(illustrative 300 ms; SD TTL 3 s assumption)* shall hold last safe local state; `CrashUnlockReq` carries independent E2E and top priority. | Preserve safe state on service loss. | ASIL-B *(illustrative)* | `REQ-BD-IF-002`, `REQ-BD-IF-004` | Network fault injection and E2E status check | `UC-BCM-02`, `UC-BCM-03` |

### 3.8 Environmental, EMC, thermal and power requirements

| ID | Level | Requirement statement | Rationale | ASIL / Priority | Source / Trace to existing ID | Verification method | Linked scenarios |
|---|---|---|---|---|---|---|---|
| `REQ-BCM-EN-001` | HWE | Hardware shall meet ISO 16750-2:2023 code A 6–16 V DC, 18 V / 60 min overvoltage, 26 V / `60 ± 6` s jump start, 18 V / 400 ms transient overvoltage and load dump test A or B as specified by the vehicle electrical architecture; 24 V variant uses code E 10–32 V [Ref 5]. | Electrical stress survival without unsafe output state. | ASIL-B *(illustrative)* | `REQ-BD-EN-001`, `REQ-BD-EN-004` | ISO 16750-2 lab qualification and functional status check | `UC-BCM-04` |
| `REQ-BCM-EN-002` | HWE | Qualification shall apply OEM-derived LV 124 E-01..E-23 (E-17 short circuit, E-19 closed-circuit current, E-22 overcurrent) [Ref 6]; EMC shall be qualified separately under CISPR 25, ISO 11452 and UN R10 because ISO 16750-2 excludes EMC [Ref 5]. | Correct split of electrical and EMC test scopes. | QM / P1 | `REQ-BD-EN-002` | LV 124 and EMC test reports | `UC-BCM-05` |
| `REQ-BCM-EN-003` | HWE | eFuse and lamp drivers shall derate output current on junction-temperature rise and cut back to a compliant lighting state before thermal shutdown *(derate threshold 110 °C / cut-off 125 °C illustrative)*; outputs shall survive LV 124 E-22 3× nominal for 30 min at `Tmax` [Ref 6]. | Prevent thermal damage and sudden lighting loss. | ASIL-B *(illustrative)* | `REQ-BD-EN-003`, `REQ-BD-SF-004` | Thermal chamber load test and eFuse trip measurement | `UC-BCM-04`, `UC-BCM-05` |

---
